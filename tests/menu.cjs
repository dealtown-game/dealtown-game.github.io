// Нажать кнопку главного экрана. Если она спрятана в «Меню», сначала открыть его, как это сделал бы игрок.
module.exports=async(p,sel)=>{
  if(!await p.isVisible(sel)){
    for(const m of ['#hnav [data-h=menu]','#homeMenu'])if(await p.isVisible(m)){await p.click(m);break}
    await p.waitForSelector(sel,{state:'visible',timeout:5000});
  }
  await p.click(sel);
};
