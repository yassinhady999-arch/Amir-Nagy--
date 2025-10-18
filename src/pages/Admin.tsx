import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Header } from "@/components/Header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandInput, CommandEmpty, CommandGroup, CommandItem, CommandList } from "@/components/ui/command";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Shield, Send, UserPlus, LogOut, Calendar, ChevronDown } from "lucide-react";
import { format } from "date-fns";
import { ar } from "date-fns/locale";

const ADMIN_CODE = "12345qwert";

interface Student {
  id: string;
  name: string;
  grade: string;
  parent_id: string;
  parents: {
    name: string;
  };
}

interface Attendance {
  id: string;
  scanned_at: string;
  students: {
    name: string;
    grade: string;
  };
}

const Admin = () => {
  const [authenticated, setAuthenticated] = useState(false);
  const [code, setCode] = useState("");
  const [students, setStudents] = useState<Student[]>([]);
  const [recentAttendance, setRecentAttendance] = useState<Attendance[]>([]);
  const [loading, setLoading] = useState(false);
  const [openGradeFormStudentSelect, setOpenGradeFormStudentSelect] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();

  const [gradeForm, setGradeForm] = useState({
    studentId: "",
    examName: "",
    maxScore: "",
    studentScore: ""
  });

  const [manualAttendance, setManualAttendance] = useState({
    studentId: ""
  });
  const [openManualAttendanceStudentSelect, setOpenManualAttendanceStudentSelect] = useState(false);

  useEffect(() => {
    if (authenticated) {
      loadData();
    }
  }, [authenticated]);

  const loadData = async () => {
    const { data: studentsData } = await supabase
      .from("students")
      .select("*, parents(*)")
      .order("name");

    if (studentsData) {
      setStudents(studentsData);
    }

    const { data: attendanceData } = await supabase
      .from("attendance")
      .select("*, students(*)")
      .order("scanned_at", { ascending: false })
      .limit(20);

    if (attendanceData) {
      setRecentAttendance(attendanceData);
    }
  };

  const handleAuth = (e: React.FormEvent) => {
    e.preventDefault();
    if (code === ADMIN_CODE) {
      setAuthenticated(true);
      toast({
        title: "مرحباً بك",
        description: "تم الدخول إلى لوحة الإدارة"
      });
    } else {
      toast({
        title: "خطأ",
        description: "الكود غير صحيح",
        variant: "destructive"
      });
    }
  };

  const handleSendGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const student = students.find(s => s.id === gradeForm.studentId);
      if (!student) return;

      const { error: gradeError } = await supabase
        .from("grades")
        .insert({
          student_id: gradeForm.studentId,
          exam_name: gradeForm.examName,
          max_score: parseInt(gradeForm.maxScore),
          student_score: parseInt(gradeForm.studentScore)
        });

      if (gradeError) {
        toast({
          title: "خطأ",
          description: "فشل إرسال الدرجة",
          variant: "destructive"
        });
        return;
      }

      await supabase
        .from("notifications")
        .insert({
          parent_id: student.parent_id,
          student_id: student.id,
          type: "grade",
          message: `تم إضافة درجة ${gradeForm.examName} للطالب ${student.name}: ${gradeForm.studentScore}/${gradeForm.maxScore}`
        });

      toast({
        title: "تم الإرسال!",
        description: "تم إرسال الدرجة وإشعار ولي الأمر"
      });

      setGradeForm({
        studentId: "",
        examName: "",
        maxScore: "",
        studentScore: ""
      });
    } catch (error) {
      console.error("Send grade error:", error);
      toast({
        title: "خطأ",
        description: "حدث خطأ أثناء الإرسال",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleManualAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const student = students.find(s => s.id === manualAttendance.studentId);
      if (!student) return;

      const { error } = await supabase
        .from("attendance")
        .insert({
          student_id: manualAttendance.studentId,
          scanned_at: new Date().toISOString(),
          scanned_by: "admin"
        });

      if (error) {
        toast({
          title: "خطأ",
          description: "فشل تسجيل الحضور",
          variant: "destructive"
        });
        return;
      }

      await supabase
        .from("notifications")
        .insert({
          parent_id: student.parent_id,
          student_id: student.id,
          type: "attendance",
          message: `تم تسجيل حضور ${student.name} يدوياً في ${format(new Date(), "PPp", { locale: ar })}`
        });

      toast({
        title: "تم التسجيل!",
        description: "تم تسجيل الحضور بنجاح"
      });

      setManualAttendance({ studentId: "" });
      loadData();
    } catch (error) {
      console.error("Manual attendance error:", error);
      toast({
        title: "خطأ",
        description: "حدث خطأ أثناء التسجيل",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-secondary/20 to-background">
        <Header title="دخول الإدارة" />
        <main className="container mx-auto px-4 py-12">
          <div className="max-w-md mx-auto">
            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-6 w-6 text-primary" />
                  دخول الإدارة
                </CardTitle>
                <CardDescription>
                  أدخل الكود السري للوصول إلى لوحة الإدارة
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleAuth} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="adminCode">الكود السري</Label>
                    <Input
                      id="adminCode"
                      type="password"
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                      placeholder="أدخل الكود"
                      required
                    />
                  </div>
                  <Button type="submit" className="w-full">
                    دخول
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={() => navigate("/")}
                  >
                    العودة للرئيسية
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-secondary/20 to-background">
      <Header title="لوحة الإدارة" />

      <main className="container mx-auto px-4 py-8">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-3xl font-bold text-foreground">لوحة تحكم الإدارة</h1>
          <Button variant="outline" onClick={() => setAuthenticated(false)} className="gap-2">
            <LogOut className="h-4 w-4" />
            تسجيل الخروج
          </Button>
        </div>

        <div className="grid gap-6 md:grid-cols-2 mb-8">
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Send className="h-5 w-5 text-primary" />
                إرسال درجات الامتحان
              </CardTitle>
              <CardDescription>
                اختر الطالب وأدخل درجته
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSendGrade} className="space-y-4">
                <div className="space-y-2">
                  <Label>الطالب</Label>
                  <Popover open={openGradeFormStudentSelect} onOpenChange={setOpenGradeFormStudentSelect}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={openGradeFormStudentSelect}
                        className="w-full justify-between"
                      >
                        {gradeForm.studentId
                          ? students.find((student) => student.id === gradeForm.studentId)?.name
                          : "اختر الطالب..."}
                        <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                      <Command>
                        <CommandInput placeholder="ابحث عن طالب..." />
                        <CommandEmpty>لم يتم العثور على طالب.</CommandEmpty>
                        <CommandGroup>
                          <CommandList>
                            {students.map((student) => (
                              <CommandItem
                                key={student.id}
                                value={student.name}
                                onSelect={(currentValue) => {
                                  setGradeForm({ ...gradeForm, studentId: student.id });
                                  setOpenGradeFormStudentSelect(false);
                                }}
                              >
                                {student.name} - {student.grade}
                              </CommandItem>
                            ))}
                          </CommandList>
                        </CommandGroup>
                      </Command>
                    </PopoverContent>
                  </Popover>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="examName">اسم الامتحان</Label>
                  <Input
                    id="examName"
                    value={gradeForm.examName}
                    onChange={(e) => setGradeForm({ ...gradeForm, examName: e.target.value })}
                    placeholder="مثال: امتحان الشهر الأول"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="maxScore">الدرجة الكاملة</Label>
                    <Input
                      id="maxScore"
                      type="number"
                      value={gradeForm.maxScore}
                      onChange={(e) => setGradeForm({ ...gradeForm, maxScore: e.target.value })}
                      placeholder="100"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="studentScore">درجة الطالب</Label>
                    <Input
                      id="studentScore"
                      type="number"
                      value={gradeForm.studentScore}
                      onChange={(e) => setGradeForm({ ...gradeForm, studentScore: e.target.value })}
                      placeholder="95"
                      required
                    />
                  </div>
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? "جاري الإرسال..." : "إرسال الدرجة"}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <UserPlus className="h-5 w-5 text-primary" />
                تسجيل حضور يدوي
              </CardTitle>
              <CardDescription>
                سجل حضور طالب بدون مسح QR
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleManualAttendance} className="space-y-4">
                <div className="space-y-2">
                  <Label>الطالب</Label>
                  <Popover open={openManualAttendanceStudentSelect} onOpenChange={setOpenManualAttendanceStudentSelect}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={openManualAttendanceStudentSelect}
                        className="w-full justify-between"
                      >
                        {manualAttendance.studentId
                          ? students.find((student) => student.id === manualAttendance.studentId)?.name
                          : "اختر الطالب..."}
                        <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                      <Command>
                        <CommandInput placeholder="ابحث عن طالب..." />
                        <CommandEmpty>لم يتم العثور على طالب.</CommandEmpty>
                        <CommandGroup>
                          <CommandList>
                            {students.map((student) => (
                              <CommandItem
                                key={student.id}
                                value={student.name}
                                onSelect={(currentValue) => {
                                  setManualAttendance({ studentId: student.id });
                                  setOpenManualAttendanceStudentSelect(false);
                                }}
                              >
                                {student.name} - {student.grade}
                              </CommandItem>
                            ))}
                          </CommandList>
                        </CommandGroup>
                      </Command>
                    </PopoverContent>
                  </Popover>
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? "جاري التسجيل..." : "تسجيل الحضور"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>

        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-primary" />
              آخر عمليات الحضور
            </CardTitle>
            <CardDescription>
              آخر 20 عملية تسجيل حضور في النظام
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>الطالب</TableHead>
                  <TableHead>الصف</TableHead>
                  <TableHead>التاريخ والوقت</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentAttendance.map((record) => (
                  <TableRow key={record.id}>
                    <TableCell className="font-medium">{record.students.name}</TableCell>
                    <TableCell>{record.students.grade}</TableCell>
                    <TableCell>
                      {format(new Date(record.scanned_at), "PPp", { locale: ar })}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default Admin;
