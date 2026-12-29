/* Which trails are closed just now, for every map and the snow itself. patrolui.js decides, everybody else only looks here. */
let shut=new Map(), n=0;
export const CLOSED_INK='#e4002b';
// Why a trail is closed, or '' when it is open.
export const closedWhy=id=>shut.get(id)||'';
export const setClosed=m=>{shut=m||new Map();n++;};
export const closedNow=()=>shut;
// Goes up with every change, so a map that keeps its picture knows when to paint again.
export const closedTurn=()=>n;
