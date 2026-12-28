/** The user preference is stable. Measured frame times only change the
 * transient rendering budget. Adapt on sustained load, never on one hitch. */
export class Quality {
  mode=-1
  pressure=0
  private slow=0
  private fast=0
  private cooldown=0
  private recovering=false
  private lastDrop=0
  get level(){return this.mode<0?Number(this.pressure<2):this.mode}
  get reflect(){return this.level>0&&this.pressure===0}
  get pixels(){return [2260000,1380000,960000,594000][this.pressure]}
  set(mode:number){
    this.mode=[0,1,2].includes(mode)?mode:-1
    this.pressure=this.slow=this.fast=this.cooldown=this.lastDrop=0
    this.recovering=false
  }
  // Read one short interval at a time. Require sustained headroom before
  // restoring detail, and back off if the previous upgrade was too costly.
  sample(fps:number){
    if(this.mode>=0)return false
    this.slow=fps<32?this.slow+1:0
    this.fast=fps>51?this.fast+1:0
    this.cooldown=Math.max(0,this.cooldown-1)
    if(this.slow>=3&&this.pressure<3){
      if(this.recovering&&this.cooldown>0)this.lastDrop=Math.min(90,this.lastDrop+25)
      this.pressure=Math.min(3,this.pressure+(fps<19?2:1))
      this.cooldown=12+this.lastDrop
      this.recovering=false
    }else if(this.fast>=12&&this.pressure>0&&!this.cooldown){
      this.pressure--
      this.recovering=true
      this.cooldown=12
    }else return false
    this.slow=this.fast=0
    return true
  }
}
