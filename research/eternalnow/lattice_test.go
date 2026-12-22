package eternalnow
import("testing";"math";"math/cmplx";"reflect")
func TestLatticeGraphs(t *testing.T){f,e:=FlowerGraph();if e!=nil||len(f.Edges)!=12{t.Fatal(f,e)};g,e:=GridGraph(3,3,true);if e!=nil||len(g.Edges)!=18{t.Fatal(g,e)};r,e:=RecursiveTree(3);if e!=nil||r.N!=15||len(r.Edges)!=14{t.Fatal(r,e)};a,_:=RandomGraph(7,12,42);b,_:=RandomGraph(7,12,42);if !reflect.DeepEqual(a,b){t.Fatal("nondeterminism")}}
func TestIsing(t *testing.T){s,_:=NewState(2);g,_:=CompleteGraph(2);s.Apply(0,Hadamard());s.Apply(1,Hadamard());if e:=s.Ising(g,1,math.Pi/4);e!=nil{t.Fatal(e)};a:=s.Amplitudes();if cmplx.Abs(a[0]-cmplx.Exp(complex(0,-math.Pi/4))/2)>1e-12||cmplx.Abs(a[1]-cmplx.Exp(complex(0,math.Pi/4))/2)>1e-12{t.Fatal(a)};if _,e:=Fidelity(a,a);e!=nil{t.Fatal(e)}}
func TestPhaseFlip(t *testing.T){s,_:=NewState(1);s.Apply(0,Hadamard());if e:=s.PhaseFlipTrajectory(1,42);e!=nil{t.Fatal(e)};x,e:=s.XExpectation(0);if e!=nil||math.Abs(x+1)>1e-12{t.Fatal(x,e)}}
