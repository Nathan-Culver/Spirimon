// Soft keyboards can shrink the visual viewport without resizing the page.
export function visibleViewportBounds({width,height,offsetTop=0,offsetLeft=0,layoutHeight=height,baselineHeight=layoutHeight,editing=false}){
 return {width:Math.max(1,width),height:Math.max(1,height),top:Math.max(0,offsetTop),left:Math.max(0,offsetLeft),keyboardOpen:editing&&Math.max(layoutHeight,baselineHeight)-height>80};
}
