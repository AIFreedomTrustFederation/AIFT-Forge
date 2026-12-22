package eternalnow

import ("errors"; "math")

// Tone describes an angular frequency in radians per unit time.
type Tone struct { Amplitude, Omega, Offset float64 }
type Drive struct { X,Y,Z []Tone; KrystalAmplitude, KrystalOmega float64 }

func harmonic(tones []Tone,t float64)(float64,error){
 if len(tones)>64||!finite(t){return 0,errors.New("invalid harmonic input")}
 var sum float64
 for _,a:=range tones {if !finite(a.Amplitude)||!finite(a.Offset){return 0,errors.New("invalid tone")};p,e:=Phase(a.Omega,t);if e!=nil{return 0,e};p=math.Mod(p+math.Mod(a.Offset,2*math.Pi),2*math.Pi);sum+=a.Amplitude*math.Cos(p);if !finite(sum){return 0,errors.New("harmonic overflow")}}
 return sum,nil
}
func (d Drive) Gate(t,dt float64)([4]complex128,error){
 var g [4]complex128
 if !finite(dt)||dt<=0{return g,errors.New("invalid timestep")}
 x,e:=harmonic(d.X,t);if e!=nil{return g,e};y,e:=harmonic(d.Y,t);if e!=nil{return g,e};z,e:=harmonic(d.Z,t);if e!=nil{return g,e}
 p,e:=Phase(d.KrystalOmega,t);if e!=nil{return g,e};r,e:=BreathingRadius(1,d.KrystalAmplitude,p);if e!=nil{return g,e}
 norm:=math.Hypot(math.Hypot(x,y),z);if !finite(norm){return g,errors.New("invalid drive norm")};if norm==0{return [4]complex128{1,0,0,1},nil}
 a:=norm*dt/2*r;if !finite(a){return g,errors.New("rotation overflow")}
 c,s:=math.Cos(a),math.Sin(a);x=x/norm*s;y=y/norm*s;z=z/norm*s
 return [4]complex128{complex(c,-z),complex(-y,-x),complex(y,-x),complex(c,z)},nil
}
// DriveEvolution uses midpoint sampling and a bounded amplitude-update budget.
// It commits only after every gate succeeds. Not safe for concurrent mutation.
func (s *State) DriveEvolution(q int,d Drive,start,dt float64,steps int)error{
 if s==nil||q<0||q>=s.n||steps<1||steps>100000||!finite(start)||!finite(dt)||dt<=0||len(s.amplitudes)==0||steps> (1<<24)/len(s.amplitudes){return errors.New("invalid or excessive evolution")}
 next:=&State{s.n,s.Amplitudes()}
 for k:=0;k<steps;k++{t:=start+(float64(k)+0.5)*dt;g,e:=d.Gate(t,dt);if e!=nil{return e};if e=next.Apply(q,g);e!=nil{return e}}
 s.amplitudes=next.amplitudes;return nil
}
