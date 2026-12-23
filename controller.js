const tile = 65536, distance = (a,b) => Math.hypot(a.x-b.x, a.y-b.y);
const angle = (a,b) => Math.atan2(b.y-a.y,b.x-a.x)*2048/Math.PI;
let rules, width, paths, slot, reverse;

// Flood all walkable tiles from the prize. Pick a short visible segment each tick.
function flood(map,p) {
  const n=map.terrain.length, cost=new Int32Array(n).fill(-1), queue=new Int32Array(n);
  const start=(p.y>>16)*width+(p.x>>16);
  queue[0]=start;
  cost[start]=0;
  for(let head=0,end=1;head<end;head++) {
    const i=queue[head];
    for(const j of [i-width,i+width,i-1,i+1]) {
      if(cost[j]!==-1 || !rules.terrainSpeed[map.terrain[j]] || Math.abs(i%width-j%width)>1) continue;
      cost[j]=cost[i]+1;
      queue[end++]=j;
    }
  }
  return cost;
}
function waypoint(u,cost) {
  let i=(u.y>>16)*width+(u.x>>16);
  for(let k=0;k<4;k++){
    const j=[i+1,i-1,i+width,i-width].find(z=>cost[z]>=0 && cost[z]<cost[i] && Math.abs(z%width-i%width)<=1);
    if(j===undefined) break;
    i=j;
  }
  return {x:(i%width+.5)*tile,y:(Math.floor(i/width)+.5)*tile};
}
globalThis.controller={
  draft(){return ['apc','apc','mbt','scout']},
  hello(h){
    rules=h.rules;
    width=h.map.width;
    paths=h.objectives.map(p=>flood(h.map,p));
    reverse={};
    slot={};
    const start=h.units[0];
    const priority=i=>distance(start,h.objectives[i])/tile-17*h.objectives[i].weight;
    const order=paths.map((_,i)=>i).sort((a,b)=>priority(a)-priority(b));
    // Pair the heavy unit with the carrier rushing the highest value point.
    h.units.forEach((u,i)=>slot[u.id]=order[[0,1,0,order.length-1][i]]);
  },
  tick(o){
    const team=o.units.filter(u=>u.alive);
    return {units:team.map(u=>{
      const spec=rules.units[u.kind],gun=spec.gun;
      const j=slot[u.id],p=o.objectives[j];
      let dest=waypoint(u,paths[j]);
      const near=distance(u,p)<p.radius*.72;
      if(distance(u,p)<p.radius+tile) dest=p;
      let foe=null,best=Infinity;
      for(const e of o.contacts){
        if(!gun.antiAir && e.kind==='drone') continue;
        const value=distance(u,e)/tile+e.hpFrac/tile*5-(e.seenBy.includes(u.id)?8:0);
        if(value<best){foe=e;best=value}
      }
      const cmd={id:u.id};
      let aim=foe||p;
      if(foe){
        const t=distance(u,foe)/gun.shellSpeed, a=foe.heading*Math.PI/2048;
        aim={x:Math.round(foe.x+Math.cos(a)*foe.speed*t),y:Math.round(foe.y+Math.sin(a)*foe.speed*t)};
        if(!u.reload && distance(u,aim)<gun.maxRange && foe.seenBy.includes(u.id)) cmd.fire=[aim.x,aim.y];
      }
      cmd.aimAt=[aim.x,aim.y];
      if(o.canMove){
        const danger=o.incoming.find(s=>distance(s,u)<3.5*tile);
        if(danger) dest={x:u.x*2-danger.x,y:u.y*2-danger.y};
        else if(near) dest=aim;
        const delta=(angle(u,dest)-u.heading+6144)%4096-2048;
        if(u.blocked && !(reverse[u.id]>=o.tick-14)) reverse[u.id]=o.tick+10;
        cmd.steer=Math.round(tile*Math.max(-1,Math.min(1,delta/spec.turnRate)));
        cmd.throttle=reverse[u.id]>=o.tick?-tile:(!near||danger)&&Math.abs(delta)<740?tile:0;
      }
      return cmd;
    })};
  }
};
