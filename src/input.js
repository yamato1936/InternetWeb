// Normalize physical keyboard controls even when the host reports a
// localized key value. Ignore composing text and modifier shortcuts.
export const MOVE_KEYS=new Set(["w","a","s","d","arrowleft","arrowright","arrowup","arrowdown"]);
const codes={KeyW:"w",KeyA:"a",KeyS:"s",KeyD:"d",KeyQ:"q",KeyE:"e",Space:" ",Digit1:"1",Digit2:"2",Digit3:"3",Digit4:"4",Numpad1:"1",Numpad2:"2",Numpad3:"3",Numpad4:"4",ArrowLeft:"arrowleft",ArrowRight:"arrowright",ArrowUp:"arrowup",ArrowDown:"arrowdown"};
export function gameKey(event){
  if(event.isComposing||event.ctrlKey||event.metaKey||event.altKey||event.target?.closest?.("input,textarea,select,[contenteditable=true]"))return null;
  const key=Object.hasOwn(codes,event.code)?codes[event.code]:String(event.key??"").toLowerCase();
  const normalized=key==="space"||key==="spacebar"?" ":key;
  return MOVE_KEYS.has(normalized)||normalized===" "||normalized==="q"||normalized==="e"||/^[1-4]$/.test(normalized)?normalized:null;
}
