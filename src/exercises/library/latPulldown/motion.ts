import { cableMovement } from "../../families/seatedCablePull";
import {
  getLatPulldownPose,
  latPulldownRepetition,
} from "../../domain/latPulldown";
export default cableMovement(latPulldownRepetition, getLatPulldownPose);
