package eternalnow
import ("errors";"math")
// PairedSummary reports a conservative two-sided Student-t 95% interval.
// For degrees of freedom above 30 use the next lower tabulated degree of freedom.
func critical95(df int) float64 {
 table:= [...]float64{0,12.706205,4.302653,3.182447,2.776446,2.570582,2.446912,2.364625,2.306005,2.262158,2.228139,2.200986,2.178813,2.160369,2.144787,2.131450,2.119906,2.109816,2.100923,2.093025,2.085964,2.079614,2.073874,2.068658,2.063899,2.059539,2.055530,2.051831,2.048408,2.045230,2.042273}
 if df<=30{return table[df]};if df<60{return table[30]};if df<120{return 2.000298};return 1.979931
}
type PairedSummary struct { Mean, StdError, Lower95, Upper95 float64; Trials int }
func summarizePairs(a,b []float64)(PairedSummary,error){
 var s PairedSummary
 if len(a)!=len(b)||len(a)<2{return s,errors.New("invalid pairs")}
 var m,m2 float64
 for i,v:=range a {d:=v-b[i];if !finite(d){return s,errors.New("nonfinite pair")};delta:=d-m;m+=delta/float64(i+1);m2+=delta*(d-m)}
 se:=math.Sqrt(math.Max(0,m2)/float64(len(a)-1)/float64(len(a)))
 t:=critical95(len(a)-1);return PairedSummary{m,se,m-t*se,m+t*se,len(a)},nil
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
