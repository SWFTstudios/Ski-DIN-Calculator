// The game fetches each run's ground when you pick it. Tests want all of them from the start.
import {RUNS,loadRun} from '../../public/course.js';
await Promise.all(Object.keys(RUNS).map(loadRun));
