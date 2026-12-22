package eternalnow
import ("errors";"math";"math/cmplx")
const MaxWord = 1 << 20
func FibonacciWord(n int) (string,error) {
 if n<0 || n>30 { return "",errors.New("invalid order") }
 a,b:="B","A"; if n==0{return a,nil}; for i:=2;i<=n;i++ {if len(a)+len(b)>MaxWord{return "",errors.New("word exceeds limit")};a,b=b,b+a};return b,nil
}
func Phase(omega,t float64)(float64,error){x:=omega*t;if math.IsNaN(x)||math.IsInf(x,0){return 0,errors.New("nonfinite phase")};x=math.Mod(x,2*math.Pi);if x<0{x+=2*math.Pi};if x>=2*math.Pi{x=0};return x,nil}
func Fidelity(a,b []complex128)(float64,error){if len(a)==0||len(a)!=len(b){return 0,errors.New("dimension mismatch")};var inner complex128;var na,nb float64;for i,x:=range a{y:=b[i];u,v:=cmplx.Abs(x),cmplx.Abs(y);na+=u*u;nb+=v*v;inner+=cmplx.Conj(x)*y};if math.IsNaN(na)||math.IsNaN(nb)||math.Abs(na-1)>1e-10||math.Abs(nb-1)>1e-10{return 0,errors.New("states must be normalized and finite")};f:=cmplx.Abs(inner);return math.Min(1,f*f),nil}
