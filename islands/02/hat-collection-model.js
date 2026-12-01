import * as T from 'three';
import {palette} from './palette-v21.js';
import {createKnittedHat} from './hat-knit-v38.js';
import {attachPins,validatePins} from './hat-metal-pins-v21.js';
window.__featurelandHatModels={build(state,lod='low'){
 const s={...state,pins:validatePins(state.pins)};
 if(s.pattern==='solid'&&(s.detail==='pom'||s.style==='Pom'))s.accent=s.color;
 return createKnittedHat(T,s,.63,palette,attachPins,lod);
},color:id=>palette[id]?.[1]||palette[0][1],colorName:id=>palette[id]?.[0]||palette[0][0]};
