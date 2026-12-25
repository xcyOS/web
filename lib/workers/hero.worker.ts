// The hero cube, off the main thread: this worker owns the canvas and every frame.
import { heroEngine } from "../engines/hero";

heroEngine(self, true);
