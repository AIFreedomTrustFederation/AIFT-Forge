package eternalnow
import("testing";"crypto/sha256")
func TestTransitionContinuity(t *testing.T){
 s,_:=NewState(1);b,e:=s.Checkpoint();if e!=nil{t.Fatal(e)}
 g:=Hadamard();next,e:=ReplayEvolution(b,0,"A",g,g);if e!=nil{t.Fatal(e)}
 after,e:=next.Checkpoint();if e!=nil{t.Fatal(e)}
 tr:=Transition{Sequence:1,Before:sha256.Sum256(b),After:sha256.Sum256(after),Word:"A",A:g,B:g}
 _,h,e:=VerifyTransition(b,tr,[32]byte{},1);if e!=nil{t.Fatal(e)}
 expected,e:=tr.Digest();if e!=nil||h!=expected{t.Fatal("digest mismatch",e)}
 if _,_,e=VerifyTransition(b,tr,h,1);e==nil{t.Fatal("wrong parent accepted")}
 if _,_,e=VerifyTransition(b,tr,[32]byte{},2);e==nil{t.Fatal("wrong sequence accepted")}
 tr.After[0]^=1;if _,_,e=VerifyTransition(b,tr,[32]byte{},1);e==nil{t.Fatal("wrong result accepted")}
}
