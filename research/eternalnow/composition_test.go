package eternalnow
import("testing";"math";"math/cmplx")
func TestConstantDrive(t *testing.T){s,_:=NewState(1);d:=Drive{X:[]Tone{{Amplitude:1}}};if e:=s.DriveEvolution(0,d,0,math.Pi/100,100);e!=nil{t.Fatal(e)};a:=s.Amplitudes();if cmplx.Abs(a[0])>1e-10||cmplx.Abs(a[1]+1i)>1e-10{t.Fatal(a)}}
func TestHarmonicDrive(t *testing.T){s,_:=NewState(2);d:=Drive{X:[]Tone{{Amplitude:1,Omega:1}},Z:[]Tone{{Amplitude:.5,Omega:(1+math.Sqrt(5))/2}},KrystalAmplitude:.5,KrystalOmega:2};if e:=s.DriveEvolution(0,d,0,.01,1000);e!=nil{t.Fatal(e)};a:=s.Amplitudes();if _,e:=Fidelity(a,a);e!=nil{t.Fatal(e)}}
func TestDriveRollback(t *testing.T){s,_:=NewState(1);d:=Drive{X:[]Tone{{Amplitude:1,Omega:math.MaxFloat64}}};if e:=s.DriveEvolution(0,d,0,1,4);e==nil||s.Amplitudes()[0]!=1{t.Fatal("rollback failed")};if e:=s.DriveEvolution(0,Drive{},0,1,100001);e==nil{t.Fatal("budget")}}
