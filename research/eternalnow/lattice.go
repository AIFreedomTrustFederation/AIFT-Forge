package eternalnow
import("errors";"math";"math/cmplx";"sort";"math/rand")
type Edge struct{ A,B int }
type Graph struct{ N int; Edges []Edge }
func NewGraph(n int,edges []Edge)(Graph,error){
 if n<1||n>MaxQubits||len(edges)>n*(n-1)/2{return Graph{},errors.New("graph bounds")}
 out:=append([]Edge(nil),edges...);seen:=map[Edge]bool{}
 for i,e:=range out{if e.A<0||e.B<0||e.A>=n||e.B>=n||e.A==e.B{return Graph{},errors.New("invalid edge")};if e.A>e.B{e.A,e.B=e.B,e.A};if seen[e]{return Graph{},errors.New("duplicate edge")};seen[e]=true;out[i]=e}
 sort.Slice(out,func(i,j int)bool{if out[i].A==out[j].A{return out[i].B<out[j].B};return out[i].A<out[j].A});return Graph{n,out},nil
}
func FlowerGraph()(Graph,error){e:=[]Edge{};for i:=1;i<=6;i++{e=append(e,Edge{0,i},Edge{i,1+i%6})};return NewGraph(7,e)}
func CompleteGraph(n int)(Graph,error){if n<1||n>MaxQubits{return Graph{},errors.New("graph bounds")};e:=[]Edge{};for i:=0;i<n;i++{for j:=i+1;j<n;j++{e=append(e,Edge{i,j})}};return NewGraph(n,e)}
func GridGraph(w,h int,wrap bool)(Graph,error){if w<2||h<2||w>MaxQubits||h>MaxQubits||w*h>MaxQubits{return Graph{},errors.New("grid bounds")};seen:=map[Edge]bool{};e:=[]Edge{};add:=func(a,b int){if a>b{a,b=b,a};k:=Edge{a,b};if !seen[k]{seen[k]=true;e=append(e,k)}};for y:=0;y<h;y++{for x:=0;x<w;x++{i:=y*w+x;if x+1<w||wrap{add(i,y*w+(x+1)%w)};if y+1<h||wrap{add(i,((y+1)%h)*w+x)}}};return NewGraph(w*h,e)}
// RecursiveTree creates a bounded binary tree of depth d, root at depth zero.
func RecursiveTree(d int)(Graph,error){if d<0||d>3{return Graph{},errors.New("depth bounds")};n:=(1<<(d+1))-1;e:=[]Edge{};for i:=1;i<n;i++{e=append(e,Edge{(i-1)/2,i})};return NewGraph(n,e)}
func RandomGraph(n,m int,seed int64)(Graph,error){g,e:=CompleteGraph(n);if e!=nil||m<0||m>len(g.Edges){return Graph{},errors.New("random graph bounds")};r:=rand.New(rand.NewSource(seed));r.Shuffle(len(g.Edges),func(i,j int){g.Edges[i],g.Edges[j]=g.Edges[j],g.Edges[i]});return NewGraph(n,g.Edges[:m])}
// Ising applies exp(-i dt sum J ZiZj), with hbar=1 and uniform J.
func(s *State) Ising(g Graph,j,dt float64)error{if s==nil||s.n!=g.N||!finite(j)||!finite(dt)||dt<0{return errors.New("invalid interaction")};g,e:=NewGraph(g.N,g.Edges);if e!=nil{return e};if len(g.Edges)*len(s.amplitudes)>1<<25{return errors.New("work budget")};a:=j*dt;if !finite(a)||!finite(a*float64(len(g.Edges))){return errors.New("phase overflow")};for i:=range s.amplitudes{sum:=0;for _,edge:=range g.Edges{if (i>>edge.A)&1==(i>>edge.B)&1{sum++}else{sum--}};s.amplitudes[i]*=cmplx.Exp(complex(0,-a*float64(sum)))};return nil}
// PhaseFlipTrajectory samples independent Z errors, not a density matrix.
func(s *State) PhaseFlipTrajectory(p float64,seed int64)error{if s==nil||!finite(p)||p<0||p>1{return errors.New("invalid probability")};r:=rand.New(rand.NewSource(seed));mask:=0;for q:=0;q<s.n;q++{if r.Float64()<p{mask|=1<<q}};for i:=range s.amplitudes{v:=i&mask;parity:=0;for v!=0{parity^=1;v&=v-1};if parity!=0{s.amplitudes[i]=-s.amplitudes[i]}};return nil}
func(s *State) XExpectation(q int)(float64,error){if s==nil||q<0||q>=s.n{return 0,errors.New("invalid qubit")};var x float64;for i,a:=range s.amplitudes{x+=real(cmplx.Conj(a)*s.amplitudes[i^(1<<q)])};if math.IsNaN(x)||math.IsInf(x,0){return 0,errors.New("invalid expectation")};return x,nil}
