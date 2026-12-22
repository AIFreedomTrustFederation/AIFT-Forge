package eternalnow
import("testing";"math";"math/cmplx")
func TestBell(t *testing.T){s,_:=NewState(2);if e:=s.Apply(0,Hadamard());e!=nil{t.Fatal(e)};if e:=s.CNOT(0,1);e!=nil{t.Fatal(e)};a:=s.Amplitudes();v:=complex(1/math.Sqrt2,0);for i,w:=range []complex128{v,0,0,v}{if cmplx.Abs(a[i]-w)>1e-12{t.Fatal(a)}};a[0]=0;if s.Amplitudes()[0]==0{t.Fatal("alias")}}
func TestReject(t *testing.T){s,_:=NewState(1);if e:=s.Apply(0,[4]complex128{2,0,0,1});e==nil{t.Fatal("nonunitary")};if e:=s.Evolve(0,"AX",Hadamard(),Hadamard());e==nil||s.Amplitudes()[0]!=1{t.Fatal("non-atomic evolution")};if _,e:=NewState(21);e==nil{t.Fatal("unbounded allocation")}}
func TestEvolution(t *testing.T){s,_:=NewState(1);if e:=s.Evolve(0,"ABA",Hadamard(),[4]complex128{1,0,0,1});e!=nil{t.Fatal(e)};if cmplx.Abs(s.Amplitudes()[0]-1)>1e-12{t.Fatal(s.Amplitudes())}}
