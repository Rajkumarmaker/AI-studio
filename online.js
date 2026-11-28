(() => {
  const API = "https://eight-ball-pool-pro-api.onrender.com";
  const $ = id => document.getElementById(id);
  const status = $("onlineStatus");
  const create = $("createRoom"), join = $("joinRoom"), leave = $("leaveRoom");
  let socket = null, currentRoom = null, myTurn = false;
  window.poolOnlineCanShoot = () => Boolean(currentRoom && socket?.connected && myTurn);
  const setStatus = text => { status.textContent = text; };
  function connect() {
    if (!window.io) { setStatus("Online connection library could not load. Check your internet connection."); return null; }
    if (socket?.connected) return socket;
    if (!socket) {
      socket = window.io(API, { transports: ["websocket", "polling"], timeout: 12000 });
      socket.on("connect", () => setStatus("Connected to online server. Create or join a room."));
      socket.on("connect_error", () => setStatus("Online server is waking up or unavailable. Try again in a moment."));
      socket.on("room-state", state => {
        currentRoom = state.code;
        myTurn = state.players.findIndex(p => p.id === socket.id) === state.turn;
        $("turnLabel").textContent = myTurn ? "YOUR TURN" : "OPPONENT'S TURN";
        leave.disabled = false;
        setStatus("Room " + state.code + " · " + state.players.map(p => p.name).join(" vs ") + (state.status === "waiting" ? " · Waiting for a friend…" : " · Match ready"));
      });
      socket.on("remote-shot", data => {
        if (data.playerId === socket.id) return;
        window.dispatchEvent(new CustomEvent("pool-remote-shot", { detail: data.shot }));
      });
      socket.on("turn-changed", data => {
        myTurn = data.playerId === socket.id;
        $("turnLabel").textContent = myTurn ? "YOUR TURN" : "OPPONENT'S TURN";
      });
      socket.on("opponent-left", data => setStatus(data.message || "Opponent left."));
      socket.on("disconnect", () => { currentRoom = null; leave.disabled = true; setStatus("Disconnected from online server."); });
    }
    return socket;
  }
  function emitWithAck(event, payload) {
    const s = connect();
    if (!s) return;
    if (!s.connected) {
      s.once("connect", () => s.emit(event, payload, result => handleResult(result)));
      return;
    }
    s.emit(event, payload, handleResult);
  }
  function handleResult(result) {
    if (!result?.ok) { setStatus(result?.error || "Could not complete room action."); return; }
    currentRoom = result.room.code;
    setStatus("Room " + currentRoom + " created/joined. Share the code with your friend.");
    $("roomCode").value = currentRoom;
    leave.disabled = false;
  }
  create.addEventListener("click", () => {
    window.dispatchEvent(new CustomEvent("pool-online-mode"));
    const name = $("playerName").value.trim() || window.poolProfile?.getName?.() || "Player 1";
    emitWithAck("create-room", { name });
    document.querySelectorAll(".mode-card").forEach(x => x.classList.toggle("active",x.dataset.mode==="online"));
  });
  join.addEventListener("click", () => {
    window.dispatchEvent(new CustomEvent("pool-online-mode"));
    const code = $("roomCode").value.trim().toUpperCase();
    if (code.length !== 6) { setStatus("Enter the 6-character room code first."); return; }
    emitWithAck("join-room", { code, name: $("playerName").value.trim() || window.poolProfile?.getName?.() || "Player 2" });
    document.querySelectorAll(".mode-card").forEach(x => x.classList.toggle("active",x.dataset.mode==="online"));
  });
  leave.addEventListener("click", () => {
    if (socket?.connected) socket.emit("leave-room");
    currentRoom = null; myTurn = false; leave.disabled = true;
    $("turnLabel").textContent = "YOUR TURN";
    setStatus("You left the room.");
    window.dispatchEvent(new CustomEvent("pool-practice-mode"));
  });
  window.addEventListener("pool-shot", event => {
    if (!currentRoom || !socket?.connected) return;
    if (!myTurn) { setStatus("Wait for your opponent's turn."); return; }
    socket.emit("shot", { angle: event.detail.angle, power: event.detail.power });
  });
  window.addEventListener("pool-remote-shot", event => {
    const shot = event.detail;
    window.dispatchEvent(new CustomEvent("pool-apply-shot", { detail: shot }));
  });
  connect();
 })();