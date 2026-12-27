/* The clock of the single player game. A day goes by in 48 minutes of play: one game minute is two real seconds. Only numbers in here.
   Time is one number, the game minutes since midnight before day one. It is kept as `S.clock`, only ever goes up, and stands still
   whenever you are not riding by yourself (hub.js, gameTime). weather.js turns the hour into light. */
export const RATE=.5, DAY=1440, START=8*60+30; // game minutes in a second, minutes in a day, and when day one begins for you
export const clean=n=>Number.isFinite(n)&&n>=0&&n<1e9?n:START;
export const partOf=h=>h>=6&&h<11?'morning':h>=11&&h<16?'day':h>=16&&h<19?'evening':'night';
export function read(now){now=clean(now);const hour=now%DAY/60;return {now,day:Math.floor(now/DAY)+1,hour,part:partOf(hour)};}
export const says=now=>{const m=Math.floor(clean(now)%DAY), h=Math.floor(m/60);return `${h%12||12}:${String(m%60).padStart(2,'0')} ${h<12?'am':'pm'}`;};
export const stamp=now=>`Day ${read(now).day}, ${says(now)}`;
/* Resting. The next time it is `hour`, at least half an hour from now. */
export const WAKE={morning:['morning',7.5],noon:['midday',12.5],evening:['evening',17],night:['night',19.5]};
export function until(now,hour){now=clean(now);let t=Math.floor(now/DAY)*DAY+hour*60;while(t<now+30)t+=DAY;return t;}
// What you can rest until, the soonest first: [[id, name, when], …].
export const rests=now=>Object.entries(WAKE).map(([id,[name,h]])=>[id,name,until(now,h)]).sort((a,b)=>a[2]-b[2]);
