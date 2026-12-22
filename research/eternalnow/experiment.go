package eternalnow
import("errors";"math";"math/rand")
type Experiment struct { Graph Graph; Steps, Trials int; DT, Coupling, Noise float64; Seed int64; Schedule string }
type Result struct { MeanFidelity, StdError, MeanX float64; Trials int; MeanCommonFidelity, DriveEnergy float64 }
func RunExperiment(c Experiment)(Result,error){ return runExperiment(c,nil) }
func runExperiment(c Experiment, observe func(float64,float64))(Result,error){
 var out Result
 g,e:=NewGraph(c.Graph.N,c.Graph.Edges);if e!=nil{return out,e}
 if c.Steps<1||c.Steps>1024||c.Trials<2||c.Trials>1024||!finite(c.DT)||c.DT<=0||!finite(c.Coupling)||!finite(c.Noise)||c.Noise<0||c.Noise>1{return out,errors.New("invalid experiment")}
 work:=int64(c.Steps)*int64(c.Trials+1)*int64(1<<g.N)*int64(len(g.Edges)+g.N+1)
 if work>1<<27{return out,errors.New("experiment work budget")}
 word:="";switch c.Schedule{case "periodic","random","krystal":case "fibonacci":for n:=0;n<20;n++{word,e=FibonacciWord(n);if e!=nil{return out,e};if len(word)>=c.Steps{break}};default:return out,errors.New("unknown schedule")}
 schedule:=make([]bool,c.Steps);rng:=rand.New(rand.NewSource(c.Seed));for k:=range schedule{switch c.Schedule{case "periodic":schedule[k]=k%2==0;case "random":schedule[k]=rng.Intn(2)==0;case "fibonacci":schedule[k]=word[k]=='A';case "krystal":schedule[k]=true}}
 amplitudes:=make([]float64,c.Steps);var energy float64;for k,a:=range schedule{v:=1.;if !a{v=-1};if c.Schedule=="krystal"{v,e=BreathingRadius(1,.5,float64(k)*c.DT);if e!=nil{return out,e}};amplitudes[k]=v;energy+=v*v};scale:=math.Sqrt(energy/float64(c.Steps));energy=0;for k:=range amplitudes{amplitudes[k]/=scale;energy+=amplitudes[k]*amplitudes[k]*c.DT};if !finite(energy){return out,errors.New("energy overflow")};noiseRNG:=rand.New(rand.NewSource(c.Seed ^ 0x4e4f495345));
 run:=func(noisy bool,seed int64)(*State,error){s,e:=NewState(g.N);if e!=nil{return nil,e};for q:=0;q<g.N;q++{if e=s.Apply(q,Hadamard());e!=nil{return nil,e}};r:=rand.New(rand.NewSource(seed));for _,amp:=range amplitudes{d:=Drive{X:[]Tone{{Amplitude:amp}}};gate,e:=d.Gate(0,c.DT);if e!=nil{return nil,e};if e=s.Apply(0,gate);e!=nil{return nil,e};if e=s.Ising(g,c.Coupling,c.DT);e!=nil{return nil,e};if noisy{if e=s.PhaseFlipTrajectory(c.Noise,r.Int63());e!=nil{return nil,e}}};return s,nil}
 ideal,e:=run(false,0);if e!=nil{return out,e};target:=ideal.Amplitudes();common,e:=NewState(g.N);if e!=nil{return out,e};for q:=0;q<g.N;q++{if e=common.Apply(q,Hadamard());e!=nil{return out,e}};commonTarget:=common.Amplitudes();var m,m2,x,cf float64
 for i:=0;i<c.Trials;i++{s,e:=run(true,noiseRNG.Int63());if e!=nil{return Result{},e};f,e:=Fidelity(target,s.Amplitudes());if e!=nil{return Result{},e};v,e:=s.XExpectation(0);if e!=nil{return Result{},e};fc,e:=Fidelity(commonTarget,s.Amplitudes());if e!=nil{return Result{},e};if observe!=nil{observe(f,fc)};cf+=fc;delta:=f-m;m+=delta/float64(i+1);m2+=delta*(f-m);x+=v}
 return Result{m,math.Sqrt(math.Max(0,m2)/float64(c.Trials-1)/float64(c.Trials)),x/float64(c.Trials),c.Trials,cf/float64(c.Trials),energy},nil
}
