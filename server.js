const express = require("express");
const http = require("node:http");
const crypto = require("node:crypto");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: process.env.ALLOWED_ORIGIN ? process.env.ALLOWED_ORIGIN.split(",") : "*" },
  pingInterval: 25000,
  pingTimeout: 20000
});
const PORT = Number(process.env.PORT || 3000);
const rooms = new Map();

app.use(express.static(__dirname));
app.get("/health", (_req, res) => res.json({ ok: true, app: "8 Ball Pool Pro", rooms: rooms.size }));
app.get("/api/status", (_req, res) => res.json({ name: "8 Ball Pool Pro", version: "1.0.0", multiplayer: true }));

function makeCode() {
  return crypto.randomBytes(3).toString("hex").toUpperCase();
}
function snapshot(room) {
  return {
    code: room.code,
    players: room.players.map(p => ({ id: p.id, name: p.name })),
    turn: room.turn,
    status: room.players.length === 2 ? "playing" : "waiting"
  };
}
function leaveRoom(socket) {
  const code = socket.data.roomCode;
  if (!code) return;
  const room = rooms.get(code);
  socket.data.roomCode = null;
  socket.leave(code);
  if (!room) return;
  room.players = room.players.filter(p => p.id !== socket.id);
  if (room.players.length === 0) {
    rooms.delete(code);
    return;
  }
  room.turn = 0;
  io.to(code).emit("opponent-left", { message: "Your opponent left the room." });
  io.to(code).emit("room-state", snapshot(room));
}

io.on("connection", socket => {
  socket.on("create-room", (payload = {}, callback = () => {}) => {
    leaveRoom(socket);
    if (rooms.size >= 1000) return callback({ ok: false, error: "Rooms are busy. Try again shortly." });
    let code = makeCode();
    while (rooms.has(code)) code = makeCode();
    const room = {
      code,
      players: [{ id: socket.id, name: String(payload.name || "Player 1").trim().slice(0, 18) || "Player 1" }],
      turn: 0,
      lastShotAt: 0
    };
    rooms.set(code, room);
    socket.join(code);
    socket.data.roomCode = code;
    callback({ ok: true, room: snapshot(room) });
    io.to(code).emit("room-state", snapshot(room));
  });

  socket.on("join-room", (payload = {}, callback = () => {}) => {
    leaveRoom(socket);
    const code = String(payload.code || "").trim().toUpperCase();
    const room = rooms.get(code);
    if (!room) return callback({ ok: false, error: "Room not found. Check the 6-character code." });
    if (room.players.length >= 2) return callback({ ok: false, error: "This room is full." });
    room.players.push({ id: socket.id, name: String(payload.name || "Player 2").trim().slice(0, 18) || "Player 2" });
    socket.join(code);
    socket.data.roomCode = code;
    room.turn = 0;
    callback({ ok: true, room: snapshot(room) });
    io.to(code).emit("room-state", snapshot(room));
  });

  socket.on("shot", (payload = {}) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.players.length !== 2 || room.players[room.turn]?.id !== socket.id) return;
    const now = Date.now();
    if (now - room.lastShotAt < 350) return;
    const angle = Number(payload.angle);
    const power = Number(payload.power);
    if (!Number.isFinite(angle) || !Number.isFinite(power)) return;
    room.lastShotAt = now;
    const shot = { angle: Math.max(-Math.PI, Math.min(Math.PI, angle)), power: Math.max(0.1, Math.min(1, power)) };
    io.to(room.code).emit("remote-shot", { playerId: socket.id, shot });
    room.turn = 1 - room.turn;
    io.to(room.code).emit("turn-changed", { playerId: room.players[room.turn].id });
  });

  socket.on("leave-room", () => leaveRoom(socket));
  socket.on("disconnect", () => leaveRoom(socket));
});

server.listen(PORT, "0.0.0.0", () => console.log("8 Ball Pool Pro server listening on " + PORT));