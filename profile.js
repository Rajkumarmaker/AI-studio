(() => {
  const KEY="eightBallPoolPro.profile.v1";
  const $=id=>document.getElementById(id);
  const defaults={name:"Guest Player",coins:2500,shots:0,wins:0,games:0};
  let data;
  try{data={...defaults,...JSON.parse(localStorage.getItem(KEY)||"{}")}}catch{data={...defaults}}
  const save=()=>{localStorage.setItem(KEY,JSON.stringify(data));render()};
  const render=()=>{
    $("profileName").textContent=data.name;
    $("profileLevel").textContent="LEVEL "+String(Math.floor(data.shots/25)+1).padStart(2,"0");
    $("profileStats").textContent=data.wins+" wins · "+data.games+" games · "+data.shots+" shots";
    $("coins").textContent=Number(data.coins).toLocaleString("en-IN");
  };
  $("saveProfile").addEventListener("click",()=>{
    const name=$("profileInput").value.trim().slice(0,18);
    if(!name){$("profileMessage").textContent="Enter a player name first.";return}
    data.name=name;$("playerName").value=name;save();$("profileMessage").textContent="Guest profile saved on this device.";
  });
  $("profileInput").value=data.name;
  window.addEventListener("pool-shot",()=>{data.shots++;save()});
  window.addEventListener("pool-match-result",e=>{data.games++;if(e.detail?.win)data.wins++;save()});
  window.addEventListener("pool-reset-stats",()=>{data.games++;save()});
  window.poolProfile={getName:()=>data.name,recordGame:win=>{data.games++;if(win)data.wins++;save()}};
  render();
})();