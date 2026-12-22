package eternalnow
import("crypto/sha256";"encoding/binary";"errors";"math")
// Checkpoint is a versioned simulator snapshot, not a physical quantum measurement.
func(s *State) Checkpoint()([]byte,error){
 if s==nil||s.n<1||s.n>MaxQubits||len(s.amplitudes)!=1<<s.n{return nil,errors.New("invalid state")}
 b:=make([]byte,2+16*len(s.amplitudes));b[0]=1;b[1]=byte(s.n)
 for i,v:=range s.amplitudes{binary.BigEndian.PutUint64(b[2+16*i:],math.Float64bits(real(v)));binary.BigEndian.PutUint64(b[10+16*i:],math.Float64bits(imag(v)))}
 h:=sha256.Sum256(b);return append(b,h[:]...),nil
}
func RestoreCheckpoint(b []byte)(*State,error){
 if len(b)<34||b[0]!=1||b[1]<1||b[1]>MaxQubits{return nil,errors.New("invalid checkpoint header")}
 n:=int(b[1]);size:=2+16*(1<<n)
 if len(b)!=size+32{return nil,errors.New("invalid checkpoint length")}
 h:=sha256.Sum256(b[:size]);var expected [32]byte;copy(expected[:],b[size:]);if h!=expected{return nil,errors.New("checkpoint digest mismatch")}
 s,e:=NewState(n);if e!=nil{return nil,e};var norm float64
 for i:=range s.amplitudes{r:=math.Float64frombits(binary.BigEndian.Uint64(b[2+16*i:]));v:=math.Float64frombits(binary.BigEndian.Uint64(b[10+16*i:]));if !finite(r)||!finite(v){return nil,errors.New("nonfinite amplitude")};s.amplitudes[i]=complex(r,v);norm+=r*r+v*v}
 if !finite(norm)||math.Abs(norm-1)>1e-9{return nil,errors.New("invalid state norm")}
 return s,nil
}
// ReplayEvolution restores a snapshot and atomically replays the existing word engine.
func ReplayEvolution(b []byte,q int,word string,a,c [4]complex128)(*State,error){
 s,e:=RestoreCheckpoint(b);if e!=nil{return nil,e};if e=s.Evolve(q,word,a,c);e!=nil{return nil,e};return s,nil
}
