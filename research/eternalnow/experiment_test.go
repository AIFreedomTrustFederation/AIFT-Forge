package eternalnow
import("testing";"math")
func TestExperimentNoNoise(t *testing.T){g,_:=CompleteGraph(2);for _,mode:=range []string{"periodic","random","fibonacci","krystal"}{c:=Experiment{Graph:g,Steps:8,Trials:4,DT:.1,Coupling:.2,Seed:42,Schedule:mode};r,e:=RunExperiment(c);if e!=nil||math.Abs(r.MeanFidelity-1)>1e-10{t.Fatal(mode,r,e)}}}
func TestExperimentRepeat(t *testing.T){g,_:=CompleteGraph(2);c:=Experiment{Graph:g,Steps:8,Trials:8,DT:.1,Noise:.1,Seed:42,Schedule:"fibonacci"};a,e:=RunExperiment(c);if e!=nil{t.Fatal(e)};b,e:=RunExperiment(c);if e!=nil||a!=b{t.Fatal(a,b,e)}}

func TestMatchedEnergy(t *testing.T){g,_:=CompleteGraph(2);for _,mode:=range []string{"periodic","random","fibonacci","krystal"}{r,e:=RunExperiment(Experiment{Graph:g,Steps:30,Trials:4,DT:.1,Noise:.045,Seed:42,Schedule:mode});if e!=nil||math.Abs(r.DriveEnergy-3)>1e-12||r.MeanCommonFidelity<0||r.MeanCommonFidelity>1{t.Fatal(mode,r,e)}}}
