package eternalnow
import("crypto/sha256";"encoding/binary";"errors";"math")
// Transition commits to a replayable simulator operation. It is not an authorization receipt.
type Transition struct { Previous, Before, After [32]byte; Sequence uint64; Qubit int; Word string; A,B [4]complex128 }
func (t Transition) Digest()([32]byte,error){
 if t.Sequence==0||t.Qubit<0||t.Qubit>=MaxQubits||len(t.Word)>1<<20{return [32]byte{},errors.New("invalid transition")}
 h:=sha256.New();h.Write([]byte("aift.eternalnow.transition.v1\x00"));h.Write(t.Previous[:]);h.Write(t.Before[:]);h.Write(t.After[:])
 var buf [8]byte
 put:=func(v uint64){binary.BigEndian.PutUint64(buf[:],v);h.Write(buf[:])}
 put(t.Sequence);put(uint64(t.Qubit));put(uint64(len(t.Word)));h.Write([]byte(t.Word))
 for _,g:=range [2][4]complex128{t.A,t.B}{for _,v:=range g{if !finite(real(v))||!finite(imag(v)){return [32]byte{},errors.New("nonfinite gate")};put(math.Float64bits(real(v)));put(math.Float64bits(imag(v)))}}
 var out [32]byte;copy(out[:],h.Sum(nil));return out,nil
}
// VerifyTransition requires a caller-supplied trusted previous commitment and sequence.
func VerifyTransition(b []byte,t Transition,previous [32]byte,sequence uint64)(*State,[32]byte,error){
 var zero [32]byte
 if t.Previous!=previous||t.Sequence!=sequence||sha256.Sum256(b)!=t.Before{return nil,zero,errors.New("continuity mismatch")}
 digest,e:=t.Digest();if e!=nil{return nil,zero,e}
 s,e:=ReplayEvolution(b,t.Qubit,t.Word,t.A,t.B);if e!=nil{return nil,zero,e}
 after,e:=s.Checkpoint();if e!=nil{return nil,zero,e};if sha256.Sum256(after)!=t.After{return nil,zero,errors.New("replay commitment mismatch")}
 return s,digest,nil
}
