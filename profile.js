(() => {
  const KEY="eightBallPoolPro.profile.v2";
  const $=id=>document.getElementById(id);
  const defaults={name:"Guest Player",coins:2500,shots:0,wins:0,games:0,ownedCues:["classic"],activeCue:"classic",dailyClaimDate:"",missionDate:"",mission:{shots:0,games:0,wins:0},claimedMissions:[]};
  const today=()=>new Date().toLocaleDateString("en-CA");
  let data;
  try{data={...defaults,...JSON.parse(localStorage.getItem(KEY)||localStorage.getItem("eightBallPoolPro.profile.v1")||"{}")}}catch{data={...defaults}}
  data.ownedCues=Array.isArray(data.ownedCues)&&data.ownedCues.length?data.ownedCues:["classic"];
  data.mission=data.mission||{shots:0,games:0,wins:0};
  data.claimedMissions=Array.isArray(data.claimedMissions)?data.claimedMissions:[];
  if(data.missionDate!==today()){data.mission={shots:0,games:0,wins:0};data.claimedMissions=[];data.missionDate=today()}
  const cueInfo={classic:{name:"Classic",price:0,color:"#d9b36b"},ember:{name:"Ember",price:750,color:"#e16b36"},royal:{name:"Royal",price:1500,color:"#9ca9ff"}};
  const save=()=>{localStorage.setItem(KEY,JSON.stringify(data));render()};
  const progress=(key,max)=>Math.min(100,(Number(data.mission[key])||0)/max*100);
  function render(){
    $("profileName").textContent=data.name;
    const level=Math.floor(data.shots/25)+1;
    $("profileLevel").textContent="LEVEL "+String(level).padStart(2,"0");
    $("hubLevel").textContent="LEVEL "+String(level).padStart(2,"0");
    $("profileStats").textContent=data.wins+" wins · "+data.games+" games · "+data.shots+" shots";
    $("coins").textContent=Number(data.coins).toLocaleString("en-IN");
    $("cueBalance").textContent=Number(data.coins).toLocaleString("en-IN")+" coins";
    const claimed=data.dailyClaimDate===today();
    $("claimDaily").disabled=claimed;
    $("claimDaily").textContent=claimed?"CLAIMED":"CLAIM +500";
    $("dailyRewardText").textContent=claimed?"Daily reward collected":"Claim your daily 500 coins";
    $("dailyRewardStatus").textContent=claimed?"Next reward available tomorrow":"One reward every day";
    const missions=[["shots",5],["games",1],["wins",1]];
    for(const [key,max] of missions){
      $("mission"+key[0].toUpperCase()+key.slice(1)).textContent=Math.min(data.mission[key]||0,max)+" / "+max+(data.claimedMissions.includes(key)?" · COMPLETE":"");
      $("bar"+key[0].toUpperCase()+key.slice(1)).style.width=progress(key,max)+"%";
    }
    document.querySelectorAll(".cue-option").forEach(btn=>{
      const key=btn.dataset.cue,owned=data.ownedCues.includes(key),active=data.activeCue===key;
      btn.classList.toggle("selected",active);
      btn.querySelector("em").textContent=active?"EQUIPPED":owned?"EQUIP":"BUY";
    });
  }
  function missionReward(key,max,reward){
    if((data.mission[key]||0)>=max&&!data.claimedMissions.includes(key)){
      data.claimedMissions.push(key);data.coins+=reward;
      $("cueMessage").textContent="Mission complete! +"+reward+" coins earned.";
    }
  }
  $("saveProfile").addEventListener("click",()=>{
    const name=$("profileInput").value.trim().slice(0,18);
    if(!name){$("profileMessage").textContent="Enter a player name first.";return}
    data.name=name;$("playerName").value=name;save();$("profileMessage").textContent="Guest profile saved on this device.";
  });
  $("profileInput").value=data.name;
  $("claimDaily").addEventListener("click",()=>{
    if(data.dailyClaimDate===today())return;
    data.dailyClaimDate=today();data.coins+=500;save();
    $("profileMessage").textContent="Daily bonus collected: 500 coins!";
  });
  document.querySelectorAll(".cue-option").forEach(btn=>btn.addEventListener("click",()=>{
    const key=btn.dataset.cue,item=cueInfo[key];if(!item)return;
    if(!data.ownedCues.includes(key)){
      if(data.coins<item.price){$("cueMessage").textContent="Not enough coins for this cue yet.";return}
      data.coins-=item.price;data.ownedCues.push(key);
    }
    data.activeCue=key;save();$("cueMessage").textContent=item.name+" cue equipped.";
    window.dispatchEvent(new CustomEvent("pool-cue-change",{detail:{cue:key,color:item.color}}));
  }));
  window.addEventListener("pool-shot",()=>{
    data.shots++;data.mission.shots=(data.mission.shots||0)+1;
    missionReward("shots",5,100);save();
  });
  window.addEventListener("pool-match-result",e=>{
    data.games++;data.mission.games=(data.mission.games||0)+1;
    if(e.detail?.win){data.wins++;data.mission.wins=(data.mission.wins||0)+1}
    missionReward("games",1,250);missionReward("wins",1,500);save();
  });
  window.poolProfile={getName:()=>data.name,recordGame:win=>window.dispatchEvent(new CustomEvent("pool-match-result",{detail:{win:Boolean(win)}})),refresh:render,addCoins:amount=>{data.coins+=Math.max(0,Number(amount)||0);save()}};
  window.poolCueColor=()=>cueInfo[data.activeCue]?.color||cueInfo.classic.color;
  render();
  window.dispatchEvent(new CustomEvent("pool-cue-change",{detail:{cue:data.activeCue,color:window.poolCueColor()}}));
})();