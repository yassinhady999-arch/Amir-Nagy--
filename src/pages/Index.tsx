import { useState } from "react";
import { Header } from "@/components/Header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import bcrypt from "bcryptjs";

const Index = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();

  const [loginData, setLoginData] = useState({ phone: "", password: "" });
  const [signupData, setSignupData] = useState({
    parentName: "",
    phone: "",
    password: "",
    studentName: "",
    grade: ""
  });

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { data: parent, error } = await supabase
        .from("parents")
        .select("*")
        .eq("phone", loginData.phone)
        .single();

      if (error || !parent) {
        toast({
          title: "خطأ",
          description: "رقم الهاتف أو كلمة المرور غير صحيحة",
          variant: "destructive"
        });
        setLoading(false);
        return;
      }

      const isValid = await bcrypt.compare(loginData.password, parent.password_hash);
      
      if (!isValid) {
        toast({
          title: "خطأ",
          description: "رقم الهاتف أو كلمة المرور غير صحيحة",
          variant: "destructive"
        });
        setLoading(false);
        return;
      }

      toast({
        title: "مرحباً!",
        description: "تم تسجيل الدخول بنجاح"
      });

      navigate(`/parent/${parent.id}`);
    } catch (error) {
      console.error("Login error:", error);
      toast({
        title: "خطأ",
        description: "حدث خطأ أثناء تسجيل الدخول",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    // Validate phone number
    if (!signupData.phone.startsWith("01") || signupData.phone.length !== 11) {
      toast({
        title: "خطأ",
        description: "يجب أن يبدأ رقم الهاتف بـ 01 ويتكون من 11 رقمًا",
        variant: "destructive"
      });
      setLoading(false);
      return;
    }

    // Validate student name is four parts
    if (signupData.studentName.trim().split(" ").filter(n => n).length < 4) {
      toast({
        title: "خطأ",
        description: "يجب أن يكون اسم الطالب رباعي",
        variant: "destructive"
      });
      setLoading(false);
      return;
    }

    try {
      const hashedPassword = await bcrypt.hash(signupData.password, 10);
      
      const { data: parent, error: parentError } = await supabase
        .from("parents")
        .insert({
          name: signupData.parentName,
          phone: signupData.phone,
          password_hash: hashedPassword
        })
        .select()
        .single();

      if (parentError) {
        if (parentError.code === "23505") {
          toast({
            title: "خطأ",
            description: "رقم الهاتف مسجل مسبقاً",
            variant: "destructive"
          });
        } else {
          toast({
            title: "خطأ",
            description: "حدث خطأ أثناء التسجيل",
            variant: "destructive"
          });
        }
        setLoading(false);
        return;
      }

      const qrCode = `QA-${parent.id}-${Date.now()}`;

      const { error: studentError } = await supabase
        .from("students")
        .insert({
          parent_id: parent.id,
          name: signupData.studentName,
          grade: signupData.grade,
          qr_code: qrCode
        });

      if (studentError) {
        toast({
          title: "خطأ",
          description: "حدث خطأ أثناء إضافة الطالب",
          variant: "destructive"
        });
        setLoading(false);
        return;
      }

      toast({
        title: "تم التسجيل بنجاح!",
        description: "يمكنك الآن تسجيل الدخول"
      });

      navigate(`/parent/${parent.id}`);
    } catch (error) {
      console.error("Signup error:", error);
      toast({
        title: "خطأ",
        description: "حدث خطأ أثناء التسجيل",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-secondary/20 to-background">
      <Header />
      
      <main className="container mx-auto px-4 py-12">
        <div className="max-w-md mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-foreground mb-2">
              نظام الحضور الذكي
            </h1>
            <p className="text-muted-foreground">
              سجل حضور طلابك بسهولة وسرعة
            </p>
          </div>

          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle>{isLogin ? "تسجيل الدخول" : "إنشاء حساب جديد"}</CardTitle>
              <CardDescription>
                {isLogin
                  ? "أدخل رقم الهاتف وكلمة المرور"
                  : "سجل حسابك وحساب ابنك/ابنتك"}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLogin ? (
                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="phone">رقم الهاتف</Label>
                    <Input
                      id="phone"
                      type="tel"
                      placeholder="01xxxxxxxx"
                      value={loginData.phone}
                      onChange={(e) => setLoginData({ ...loginData, phone: e.target.value })}
                      required
                      dir="ltr"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="password">كلمة المرور</Label>
                    <Input
                      id="password"
                      type="password"
                      value={loginData.password}
                      onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
                      required
                    />
                  </div>
                  <Button type="submit" className="w-full" disabled={loading}>
                    {loading ? "جاري التحميل..." : "دخول"}
                  </Button>
                </form>
              ) : (
                <form onSubmit={handleSignup} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="parentName">اسم ولي الأمر</Label>
                    <Input
                      id="parentName"
                      value={signupData.parentName}
                      onChange={(e) => setSignupData({ ...signupData, parentName: e.target.value })}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signupPhone">رقم الهاتف</Label>
                    <Input
                      id="signupPhone"
                      type="tel"
                      placeholder="01xxxxxxxx"
                      value={signupData.phone}
                      onChange={(e) => setSignupData({ ...signupData, phone: e.target.value })}
                      required
                      dir="ltr"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signupPassword">كلمة المرور</Label>
                    <Input
                      id="signupPassword"
                      type="password"
                      value={signupData.password}
                      onChange={(e) => setSignupData({ ...signupData, password: e.target.value })}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="studentName">اسم الطالب/الطالبة</Label>
                    <Input
                      id="studentName"
                      value={signupData.studentName}
                      onChange={(e) => setSignupData({ ...signupData, studentName: e.target.value })}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="grade">الصف الدراسي</Label>
                    <Select value={signupData.grade} onValueChange={(value) => setSignupData({ ...signupData, grade: value })}>
                      <SelectTrigger>
                        <SelectValue placeholder="اختر الصف" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="الأول الثانوي">الأول الثانوي</SelectItem>
                        <SelectItem value="الثاني الثانوي">الثاني الثانوي</SelectItem>
                        <SelectItem value="الثالث الثانوي">الثالث الثانوي</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <Button type="submit" className="w-full" disabled={loading}>
                    {loading ? "جاري التحميل..." : "تسجيل"}
                  </Button>
                </form>
              )}

              <div className="mt-4 text-center">
                <Button
                  variant="link"
                  onClick={() => setIsLogin(!isLogin)}
                  className="text-sm"
                >
                  {isLogin ? "ليس لديك حساب؟ سجل الآن" : "لديك حساب؟ سجل الدخول"}
                </Button>
              </div>
            </CardContent>
          </Card>

          <div className="mt-6 flex justify-center gap-4">
            <Button
              variant="outline"
              onClick={() => navigate("/admin")}
              className="w-full max-w-xs"
            >
              دخول الإدارة
            </Button>
            <Button
              variant="outline"
              onClick={() => navigate("/scanner")}
              className="w-full max-w-xs"
            >
              دخول الماسح
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Index;
