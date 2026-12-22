package eternalnow

import (
 "errors"
 "math"
 "math/cmplx"
)

const MaxQubits = 20

type State struct { n int; amplitudes []complex128 }

func NewState(n int) (*State,error) {
 if n<1 || n>MaxQubits { return nil,errors.New("qubit count outside bounds") }
 a:=make([]complex128,1<<n); a[0]=1; return &State{n,a},nil
}
func (s *State) Amplitudes() []complex128 { return append([]complex128(nil),s.amplitudes...) }
func (s *State) Apply(q int,g [4]complex128) error {
 if s==nil || q<0 || q>=s.n {return errors.New("invalid qubit")}
 for _,v:=range g {if math.IsNaN(cmplx.Abs(v))||math.IsInf(cmplx.Abs(v),0){return errors.New("nonfinite gate")}}
 if math.Abs(cmplx.Abs(g[0])*cmplx.Abs(g[0])+cmplx.Abs(g[2])*cmplx.Abs(g[2])-1)>1e-12 || math.Abs(cmplx.Abs(g[1])*cmplx.Abs(g[1])+cmplx.Abs(g[3])*cmplx.Abs(g[3])-1)>1e-12 || cmplx.Abs(cmplx.Conj(g[0])*g[1]+cmplx.Conj(g[2])*g[3])>1e-12 {return errors.New("nonunitary gate")}
 mask:=1<<q; for i:=range s.amplitudes {if i&mask==0 {j:=i|mask;a,b:=s.amplitudes[i],s.amplitudes[j];s.amplitudes[i]=g[0]*a+g[1]*b;s.amplitudes[j]=g[2]*a+g[3]*b}};return nil
}
func (s *State) CNOT(control,target int) error {
 if s==nil||control<0||target<0||control>=s.n||target>=s.n||control==target{return errors.New("invalid CNOT")};c,t:=1<<control,1<<target;for i:=range s.amplitudes{if i&c!=0&&i&t==0{j:=i|t;s.amplitudes[i],s.amplitudes[j]=s.amplitudes[j],s.amplitudes[i]}};return nil
}
func Hadamard() [4]complex128 {v:=complex(1/math.Sqrt2,0);return [4]complex128{v,v,v,-v}}
func (s *State) Evolve(q int,word string,a,b [4]complex128) error {
 if s==nil||len(word)>1<<20{return errors.New("invalid evolution")};copyState:=&State{s.n,s.Amplitudes()};for _,c:=range word{var g [4]complex128;switch c{case 'A':g=a;case 'B':g=b;default:return errors.New("invalid operation")};if err:=copyState.Apply(q,g);err!=nil{return err}};s.amplitudes=copyState.amplitudes;return nil
}
