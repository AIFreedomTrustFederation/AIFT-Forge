package eternalnow
import("testing";"math")
func TestWord(t *testing.T){for n,w:=range []string{"B","A","AB","ABA","ABAAB","ABAABABA"}{got,e:=FibonacciWord(n);if e!=nil||got!=w{t.Fatal(n,got,e)}};for _,n:=range []int{-1,30,31}{if _,e:=FibonacciWord(n);e==nil{t.Fatal("expected rejection",n)}}}
func TestPhase(t *testing.T){p,e:=Phase(1,-math.Pi);if e!=nil||p!=math.Pi{t.Fatal(p,e)};if _,e=Phase(math.Inf(1),1);e==nil{t.Fatal("nonfinite accepted")}}
func TestFidelity(t *testing.T){s:=complex(1/math.Sqrt(2),0);a:=[]complex128{s,0,0,s};b:=[]complex128{s,0,0,-s};f,e:=Fidelity(a,a);if e!=nil||math.Abs(f-1)>1e-10{t.Fatal(f,e)};f,e=Fidelity(a,b);if e!=nil||f>1e-10{t.Fatal(f,e)};if _,e=Fidelity([]complex128{2},[]complex128{1});e==nil{t.Fatal("invalid state accepted")}}
