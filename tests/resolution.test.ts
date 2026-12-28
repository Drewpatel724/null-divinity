import assert from 'node:assert/strict'
import test from 'node:test'
import {AutoDetail} from '../src/resolution'

test('Auto mode reaches a faster geometry tier at every tested native size',()=>{
  for(const [w,h] of [[256,256],[390,844],[800,600],[1366,768],[1920,1080],[2240,1400]]){
    const budget=new AutoDetail()
    let scale=1
    for(let i=0;i<260;i++)scale=budget.update(1/23,scale,w*h)
    assert.equal(budget.coarse,true,w+'×'+h)
    assert.ok(scale<=1)
    assert.ok(scale>=.36)
    assert.ok(scale*scale*w*h>=Math.min(w*h,197999))
    for(let i=0;i<100;i++)scale=budget.update(1/80,scale,w*h)
    assert.ok(budget.coarse)
    for(let i=0;i<4800;i++)scale=budget.update(1/80,scale,w*h)
    assert.equal(scale,1)
    assert.equal(budget.coarse,false)
  }
})

test('A pause, cold shader build, or isolated missing frame cannot collapse detail',()=>{
  const budget=new AutoDetail()
  const pixelCount=1920*1080
  let scale=1
  for(let i=0;i<760;i++)scale=budget.update(i%61===0?.5:i%7===0?0:1/60,scale,pixelCount)
  assert.equal(scale,1)
  assert.equal(budget.coarse,false)
  for(let i=0;i<180;i++)scale=budget.update(.048,scale,pixelCount)
  assert.ok(scale<.65)
  const small=budget.update(.02,scale,260*380)
  assert.equal(small,1)
  budget.reset()
  assert.equal(budget.coarse,false)
})

test('Sustained load on a small canvas cannot flip detail repeatedly after one fast frame',()=>{
  const budget=new AutoDetail()
  let n=0,scale=1
  for(let i=0;i<1200;i++){
    const before=budget.coarse
    scale=budget.update(i%22===0?.014:.038,scale,320*480)
    if(budget.coarse!==before)n++
  }
  assert.equal(scale,1)
  assert.equal(n,1)
  assert.equal(budget.coarse,true)
})
