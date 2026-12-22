package eternalnow

import ("errors";"math")

type Point3 struct { X,Y,Z float64 }
func finite(x float64) bool {return !math.IsNaN(x)&&!math.IsInf(x,0)}
// SpiralRadius preserves the existing quarter-turn growth convention.
func SpiralRadius(r0,theta,base float64)(float64,error){
 if !finite(r0)||!finite(theta)||!finite(base)||r0<=0||base<=0{return 0,errors.New("invalid spiral")}
 r:=r0*math.Pow(base,2*theta/math.Pi);if !finite(r)||r<=0{return 0,errors.New("radius outside numeric range")};return r,nil
}
func TorusPoint(R,r,u,v float64)(Point3,error){
 if !finite(R)||!finite(r)||!finite(u)||!finite(v)||r<=0||R<=r||!finite(R+r){return Point3{},errors.New("invalid ring torus")}
 return Point3{(R+r*math.Cos(v))*math.Cos(u),(R+r*math.Cos(v))*math.Sin(u),r*math.Sin(v)},nil
}
func BreathingRadius(r0,amplitude,phase float64)(float64,error){
 if !finite(r0)||!finite(amplitude)||!finite(phase)||r0<=0||amplitude<0||amplitude>1{return 0,errors.New("invalid modulation")}
 r:=r0*math.Exp2(amplitude*math.Sin(phase));if !finite(r)||r<=0{return 0,errors.New("radius outside numeric range")};return r,nil
}
func VogelPoint(n int,spacing float64)(Point3,error){
 if n<0||n>1000000||!finite(spacing)||spacing<=0{return Point3{},errors.New("invalid sample")}
 phi:=(1+math.Sqrt(5))/2;r:=spacing*math.Sqrt(float64(n));if !finite(r){return Point3{},errors.New("radius outside numeric range")};a:=float64(n)*2*math.Pi/(phi*phi);return Point3{r*math.Cos(a),r*math.Sin(a),0},nil
}
