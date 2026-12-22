package eternalnow
import ("errors";"math")
// PairedSummary reports an asymptotic normal 95% interval, not a Student-t interval.
type PairedSummary struct { Mean, StdError, Lower95, Upper95 float64; Trials int }
func summarizePairs(a,b []float64)(PairedSummary,error){
 var s PairedSummary
 if len(a)!=len(b)||len(a)<2{return s,errors.New("invalid pairs")}
 var m,m2 float64
 for i,v:=range a {d:=v-b[i];if !finite(d){return s,errors.New("nonfinite pair")};delta:=d-m;m+=delta/float64(i+1);m2+=delta*(d-m)}
 se:=math.Sqrt(math.Max(0,m2)/float64(len(a)-1)/float64(len(a)))
 return PairedSummary{m,se,m-1.95996398454*se,m+1.95996398454*se,len(a)},nil
}
type Comparison struct { A,B Result; Trajectory,Memory PairedSummary }
// CompareSchedules holds graph, seed, noise and other experiment parameters fixed.
func CompareSchedules(c Experiment, other string)(Comparison,error){
 var out Comparison
 var a,b,x,y []float64
 var e error
 out.A,e=runExperiment(c,func(f,m float64){a=append(a,f);x=append(x,m)});if e!=nil{return Comparison{},e}
 c.Schedule=other
 out.B,e=runExperiment(c,func(f,m float64){b=append(b,f);y=append(y,m)});if e!=nil{return Comparison{},e}
 out.Trajectory,e=summarizePairs(a,b);if e!=nil{return Comparison{},e}
 out.Memory,e=summarizePairs(x,y);if e!=nil{return Comparison{},e}
 return out,nil
}
