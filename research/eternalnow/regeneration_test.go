package eternalnow
import("testing";"bytes")
func TestCheckpointReplay(t *testing.T){
 s,_:=NewState(2);if e:=s.Apply(0,Hadamard());e!=nil{t.Fatal(e)}
 b,e:=s.Checkpoint();if e!=nil{t.Fatal(e)}
 restored,e:=RestoreCheckpoint(b);if e!=nil{t.Fatal(e)}
 c,e:=restored.Checkpoint();if e!=nil||!bytes.Equal(b,c){t.Fatal("roundtrip",e)}
 a,e:=ReplayEvolution(b,0,"AB",Hadamard(),Hadamard());if e!=nil{t.Fatal(e)}
 z,e:=ReplayEvolution(b,0,"AB",Hadamard(),Hadamard());if e!=nil{t.Fatal(e)}
 ab,_:=a.Checkpoint();zb,_:=z.Checkpoint();if !bytes.Equal(ab,zb){t.Fatal("replay mismatch")}
 b[2]^=1;if _,e=RestoreCheckpoint(b);e==nil{t.Fatal("accepted corruption")}
}
func TestPairedSummary(t *testing.T){
 s,e:=summarizePairs([]float64{.5,.5,.5},[]float64{.25,.25,.25});if e!=nil||s.Mean!=.25||s.StdError!=0||s.Lower95!=.25||s.Upper95!=.25{t.Fatal(s,e)}
}

func TestSmallSampleInterval(t *testing.T){
 s,e:=summarizePairs([]float64{0,1},[]float64{0,0});if e!=nil{t.Fatal(e)};if s.Mean!=.5||s.StdError!=.5||s.Upper95<6.85||s.Upper95>6.86{t.Fatal(s)}
}
