// The background board, off the main thread: this worker owns the canvas and every frame.
import { circuitEngine } from "../engines/circuit";

circuitEngine(self, true);
