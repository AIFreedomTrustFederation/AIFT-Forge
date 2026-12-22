package eternalnow
import("testing";"math")
func TestSpiralRadius(t *testing.T){for _,b:=range []float64{2,(1+math.Sqrt(5))/2}{r,e:=SpiralRadius(3,math.Pi/2,b);if e!=nil||math.Abs(r-3*b)>1e-12{t.Fatal(r,e)}};if _,e:=SpiralRadius(1,math.Inf(1),2);e==nil{t.Fatal("invalid angle")}}
func TestTorusPoint(t *testing.T){p,e:=TorusPoint(3,1,0,0);if e!=nil||p!=(Point3{4,0,0}){t.Fatal(p,e)};if _,e:=TorusPoint(1,1,0,0);e==nil{t.Fatal("horn is not ring torus")}}
func TestBreathingRadius(t *testing.T){for _,x:=range []float64{-math.Pi/2,0,math.Pi/2}{r,e:=BreathingRadius(2,1,x);if e!=nil||r<1||r>4{t.Fatal(r,e)}}}
func TestVogelPoint(t *testing.T){p,e:=VogelPoint(4,2);if e!=nil||math.Abs(math.Hypot(p.X,p.Y)-4)>1e-12{t.Fatal(p,e)}}
