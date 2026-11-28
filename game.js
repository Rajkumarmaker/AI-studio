(() => {
  const canvas = document.getElementById("pool");
  const ctx = canvas.getContext("2d");
  const $ = id => document.getElementById(id);
  const power = $("power");
  const R = 16, FRICTION = 0.991, POCKETS = [[28,28],[500,28],[972,28],[28,542],[500,542],[972,542]];
  const palette = ["#f7f5ed","#f0c52d","#2369bd","#d63b35","#7446a5","#e87b26","#238b59","#7c2424","#17191b","#f0c52d","#2369bd","#d63b35","#7446a5","#e87b26","#238b59","#7c2424"];
  let balls = [], aim = {x:1,y:0}, dragging = false, mode = "practice", turn = 1, anim = false, frame = 0, groups = {1:null,2:null}, gameOver = false;
  const cueStart = {x:260,y:285};
  function rack() {
    balls = [{x:cueStart.x,y:cueStart.y,vx:0,vy:0,n:0,c:palette[0],pocketed:false}];
    const rackOrder=[1,9,2,10,8,3,11,4,12,5,13,6,14,7,15];let index=0;
    for(let row=0;row<5;row++) for(let col=0;col<=row;col++) {
      const number=rackOrder[index++];
      balls.push({x:690+row*29,y:285-row*16+col*32,vx:0,vy:0,n:number,c:palette[number],pocketed:false});
    }
    groups={1:null,2:null};gameOver=false;turn=1;aim={x:1,y:0};updateTurn();draw();
  }
  function resize() {
    const rect=canvas.getBoundingClientRect(),d=Math.min(window.devicePixelRatio||1,2);
    canvas.width=Math.round(rect.width*d);canvas.height=Math.round(rect.height*d);
    ctx.setTransform(canvas.width/1000,0,0,canvas.height/570,0,0);draw();
  }
  function draw() {
    ctx.clearRect(0,0,1000,570);
    ctx.strokeStyle="#d6e8d722";ctx.lineWidth=2;ctx.strokeRect(28,28,944,514);
    POCKETS.forEach(([x,y])=>{ctx.beginPath();ctx.arc(x,y,24,0,Math.PI*2);ctx.fillStyle="#04140f";ctx.fill();ctx.strokeStyle="#9e855b";ctx.lineWidth=3;ctx.stroke()});
    balls.forEach(b=>{
      if(b.pocketed)return;
      ctx.save();ctx.shadowColor="#0009";ctx.shadowBlur=9;ctx.shadowOffsetY=5;
      ctx.beginPath();ctx.arc(b.x,b.y,R,0,Math.PI*2);
      const g=ctx.createRadialGradient(b.x-6,b.y-7,2,b.x,b.y,R+1);
      g.addColorStop(0,"#fff");g.addColorStop(.22,b.c);g.addColorStop(1,"#101418");ctx.fillStyle=g;ctx.fill();ctx.restore();
      if(b.n>=9){ctx.save();ctx.beginPath();ctx.arc(b.x,b.y,7,0,Math.PI*2);ctx.fillStyle="#fff";ctx.fill();ctx.restore()}
      if(b.n){ctx.beginPath();ctx.arc(b.x,b.y,6,0,Math.PI*2);ctx.fillStyle="#fff";ctx.fill();ctx.fillStyle="#101820";ctx.font="bold 8px Arial";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(b.n,b.x,b.y+.5)}
    });
    const cue=balls[0];
    if(cue&&!cue.pocketed&&!anim&&!gameOver){
      const l=Math.hypot(aim.x,aim.y)||1,dx=aim.x/l,dy=aim.y/l;
      ctx.save();ctx.setLineDash([8,9]);ctx.strokeStyle="#fff9";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(cue.x,cue.y);ctx.lineTo(cue.x+dx*230,cue.y+dy*230);ctx.stroke();ctx.restore();
      ctx.strokeStyle=window.poolCueColor?window.poolCueColor():"#d9b36b";ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(cue.x-dx*30,cue.y-dy*30);ctx.lineTo(cue.x-dx*165,cue.y-dy*165);ctx.stroke();
    }
  }
  function point(e){const r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left)/r.width*1000,y:(e.clientY-r.top)/r.height*570}}
  canvas.addEventListener("pointerdown",e=>{if(anim||gameOver)return;dragging=true;const p=point(e),b=balls[0];aim={x:p.x-b.x,y:p.y-b.y};canvas.setPointerCapture(e.pointerId);draw()});
  canvas.addEventListener("pointermove",e=>{if(!dragging)return;const p=point(e),b=balls[0];aim={x:p.x-b.x,y:p.y-b.y};draw()});
  canvas.addEventListener("pointerup",()=>dragging=false);
  function collide(a,b) {
    if(a.pocketed||b.pocketed)return;
    const dx=b.x-a.x,dy=b.y-a.y,dist=Math.hypot(dx,dy),min=R*2;
    if(!dist||dist>=min)return;
    const nx=dx/dist,ny=dy/dist,overlap=min-dist;
    a.x-=nx*overlap/2;a.y-=ny*overlap/2;b.x+=nx*overlap/2;b.y+=ny*overlap/2;
    const rel=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;
    if(rel<0){const impulse=-rel*.96;a.vx-=impulse*nx;a.vy-=impulse*ny;b.vx+=impulse*nx;b.vy+=impulse*ny}
  }
  function pocket(b) {
    if(b.pocketed)return false;
    for(const [x,y] of POCKETS)if(Math.hypot(b.x-x,b.y-y)<31){b.pocketed=true;b.vx=b.vy=0;return true}
    return false;
  }
  function updateTurn(){ $("turnLabel").textContent=mode==="local"?(turn===1?"PLAYER 1 TURN":"PLAYER 2 TURN"):"YOUR TURN" }
  function settleMessage(pottedBalls,scratch,eight) {
    const potted=pottedBalls.length>0;
    if(mode==="local"&&!scratch&&groups[turn]===null){const first=pottedBalls.find(b=>b.n>0&&b.n!==8);if(first){groups[turn]=first.n<=7?"solids":"stripes";groups[3-turn]=groups[turn]==="solids"?"stripes":"solids"}}
    if(scratch){$("notice").textContent="Foul: cue ball pocketed. Cue ball returned to the table.";balls[0].pocketed=false;balls[0].x=cueStart.x;balls[0].y=cueStart.y;balls[0].vx=balls[0].vy=0;turn=3-turn}
    if(eight){const group=groups[turn],remaining=group?balls.some(b=>!b.pocketed&&(group==="solids"?b.n>=1&&b.n<=7:b.n>=9&&b.n<=15)):true;gameOver=true;const win=!remaining;$("notice").textContent=remaining?"8-ball pocketed too early. Game over — foul!":"8-ball pocketed. Player "+turn+" wins!";window.dispatchEvent(new CustomEvent("pool-match-result",{detail:{win}}));}
    else if(!scratch&&!potted&&mode==="local")turn=3-turn;
    updateTurn();
    if(!gameOver&&!scratch)$("notice").textContent=potted?"Great shot! You pocketed a ball.":"Shot complete. Line up your next shot.";
  }
  function simulate() {
    if(anim||gameOver)return;
    anim=true;const pottedBalls=[];let scratch=false,eight=false,steps=0;
    const tick=()=>{
      let moving=false;
      for(const b of balls){
        if(b.pocketed)continue;
        b.x+=b.vx;b.y+=b.vy;b.vx*=FRICTION;b.vy*=FRICTION;
        if(Math.abs(b.vx)+Math.abs(b.vy)>.08)moving=true;else b.vx=b.vy=0;
        if(b.x<R+27||b.x>973-R){b.vx*=-.88;b.x=Math.max(R+27,Math.min(973-R,b.x))}
        if(b.y<R+27||b.y>543-R){b.vy*=-.88;b.y=Math.max(R+27,Math.min(543-R,b.y))}
        if(pocket(b)){pottedBalls.push(b);if(b.n===0)scratch=true;if(b.n===8)eight=true}
      }
      for(let i=0;i<balls.length;i++)for(let j=i+1;j<balls.length;j++)collide(balls[i],balls[j]);
      draw();
      if((!moving&&balls.every(b=>b.pocketed||Math.abs(b.vx)+Math.abs(b.vy)<.08))||++steps>900){
        balls.forEach(b=>{if(!b.pocketed)b.vx=b.vy=0});anim=false;
        settleMessage(pottedBalls,scratch,eight);
        return;
      }
      frame=requestAnimationFrame(tick);
    };
    frame=requestAnimationFrame(tick);
  }
  function shoot(remote=false){
    if(anim||gameOver)return;
    if(mode==="online"&&!remote&&(!window.poolOnlineCanShoot||!window.poolOnlineCanShoot())){$("notice").textContent="Join a room and wait for your turn before shooting.";return;}
    const cue=balls[0];if(!cue||cue.pocketed)return;
    const l=Math.hypot(aim.x,aim.y)||1,dx=aim.x/l,dy=aim.y/l;
    const shotPower=Number(power.value)/100;
    if(!remote)window.dispatchEvent(new CustomEvent("pool-shot",{detail:{angle:Math.atan2(dy,dx),power:shotPower}}));
    cue.vx=dx*(shotPower*17);cue.vy=dy*(shotPower*17);simulate();
  }
  window.addEventListener("pool-online-mode",()=>{mode="online";updateTurn();});
  window.addEventListener("pool-practice-mode",()=>{mode="practice";updateTurn();});
  $("shootBtn").onclick=()=>shoot(false);
  window.addEventListener("pool-apply-shot",e=>{const a=Number(e.detail.angle),p=Number(e.detail.power);aim={x:Math.cos(a),y:Math.sin(a)};power.value=Math.round(Math.max(.1,Math.min(1,p))*100);$("powerValue").textContent=power.value+"%";shoot(true)});
  $("resetBtn").onclick=()=>{cancelAnimationFrame(frame);anim=false;rack();$("notice").textContent="Table reset. Drag from the cue ball to aim."};
  $("aimBtn").onclick=()=>{const cue=balls[0],target=balls.find(b=>b.n===1&&!b.pocketed)||balls.find(b=>b.n!==0&&!b.pocketed);if(target)aim={x:target.x-cue.x,y:target.y-cue.y};draw();$("notice").textContent="Aim lined up on the nearest object ball."};
  power.oninput=()=>{$("powerValue").textContent=power.value+"%"};
  document.querySelectorAll(".mode-card").forEach(btn=>btn.onclick=()=>{
    if(btn.dataset.mode==="online"){mode="online";document.querySelectorAll(".mode-card").forEach(x=>x.classList.toggle("active",x===btn));updateTurn();$("notice").textContent="Create a private room or join a friend below.";return}
    mode=btn.dataset.mode;turn=1;groups={1:null,2:null};
    document.querySelectorAll(".mode-card").forEach(x=>x.classList.toggle("active",x===btn));
    updateTurn();$("notice").textContent=mode==="local"?"Pass & Play selected. Players take turns on this device.":"Practice mode selected.";
  });
  $("plusCoins").onclick=()=>{$("notice").textContent="Coins are display-only demo coins. No purchases are enabled."};
  window.addEventListener("resize",resize);rack();resize();
})();