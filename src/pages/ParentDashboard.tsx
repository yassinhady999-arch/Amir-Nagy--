import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Header } from "@/components/Header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import QRCode from "react-qr-code";
import { Download, Printer, Bell, Calendar, LogOut } from "lucide-react";
import { format } from "date-fns";
import { ar } from "date-fns/locale";

interface Parent {
  id: string;
  name: string;
}

interface Student {
  id: string;
  name: string;
  grade: string;
  qr_code: string;
}

interface Notification {
  id: string;
  type: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

interface Attendance {
  id: string;
  scanned_at: string;
}

const ParentDashboard = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const [parent, setParent] = useState<Parent | null>(null);
  const [student, setStudent] = useState<Student | null>(null);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
    
    const notificationsChannel = supabase
      .channel('notifications-changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `parent_id=eq.${id}`
        },
        () => {
          loadNotifications();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(notificationsChannel);
    };
  }, [id]);

  const loadData = async () => {
    try {
      const { data: parentData } = await supabase
        .from("parents")
        .select("*")
        .eq("id", id)
        .single();

      if (parentData) {
        setParent(parentData);
      }

      const { data: studentData } = await supabase
        .from("students")
        .select("*")
        .eq("parent_id", id)
        .single();

      if (studentData) {
        setStudent(studentData);
        loadAttendance(studentData.id);
      }

      await loadNotifications();
    } catch (error) {
      console.error("Error loading data:", error);
      toast({
        title: "خطأ",
        description: "حدث خطأ أثناء تحميل البيانات",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const loadNotifications = async () => {
    const { data } = await supabase
      .from("notifications")
      .select("*")
      .eq("parent_id", id)
      .order("created_at", { ascending: false });

    if (data) {
      setNotifications(data);
    }
  };

  const loadAttendance = async (studentId: string) => {
    const { data } = await supabase
      .from("attendance")
      .select("*")
      .eq("student_id", studentId)
      .order("scanned_at", { ascending: false });

    if (data) {
      setAttendance(data);
    }
  };

  const markAsRead = async (notificationId: string) => {
    await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("id", notificationId);

    setNotifications(notifications.map(n => 
      n.id === notificationId ? { ...n, is_read: true } : n
    ));
  };

  const downloadQR = () => {
    const svg = document.getElementById("qr-code");
    if (!svg) return;

    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    const img = new Image();

    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      ctx?.drawImage(img, 0, 0);
      const pngFile = canvas.toDataURL("image/png");

      const downloadLink = document.createElement("a");
      downloadLink.download = `qr-${student?.name}.png`;
      downloadLink.href = pngFile;
      downloadLink.click();
    };

    img.src = "data:image/svg+xml;base64," + btoa(svgData);
  };

  const printQR = () => {
    const printWindow = window.open("", "", "width=600,height=600");
    const svg = document.getElementById("qr-code");
    if (!printWindow || !svg) return;

    printWindow.document.write(`
      <html>
        <head>
          <title>طباعة QR Code</title>
          <style>
            body { display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100vh; margin: 0; }
            h2 { margin: 20px 0; }
          </style>
        </head>
        <body>
          <h2>${student?.name}</h2>
          <h3>${student?.grade}</h3>
          ${svg.outerHTML}
          <script>
            window.onload = () => {
              window.print();
              window.close();
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-secondary/20 to-background">
        <Header title="لوحة التحكم" />
        <div className="container mx-auto px-4 py-12 text-center">
          <p className="text-muted-foreground">جاري التحميل...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-secondary/20 to-background">
      <Header title="لوحة التحكم" />

      <main className="container mx-auto px-4 py-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">
              مرحباً، {parent?.name}
            </h1>
            <p className="text-muted-foreground">متابعة حضور وأداء {student?.name}</p>
          </div>
          <Button variant="outline" onClick={() => navigate("/")} className="gap-2">
            <LogOut className="h-4 w-4" />
            تسجيل الخروج
          </Button>
        </div>

        <div className="grid gap-6 md:grid-cols-2 mb-8">
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="h-5 w-5 text-primary" />
                رمز QR الخاص بالطالب
              </CardTitle>
              <CardDescription>
                اعرض هذا الرمز عند الدخول لتسجيل الحضور
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-center p-6 bg-white rounded-lg">
                <div id="qr-code">
                  <QRCode value={student?.qr_code || ""} size={200} />
                </div>
              </div>
              <div className="text-center space-y-2">
                <p className="font-semibold text-lg">{student?.name}</p>
                <p className="text-muted-foreground">{student?.grade}</p>
              </div>
              <div className="flex gap-2">
                <Button onClick={downloadQR} variant="outline" className="flex-1 gap-2">
                  <Download className="h-4 w-4" />
                  تحميل
                </Button>
                <Button onClick={printQR} variant="outline" className="flex-1 gap-2">
                  <Printer className="h-4 w-4" />
                  طباعة
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle>إحصائيات الحضور</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-secondary/50 rounded-lg">
                  <span className="text-muted-foreground">إجمالي أيام الحضور</span>
                  <span className="text-2xl font-bold text-primary">{attendance.length}</span>
                </div>
                <div className="flex items-center justify-between p-4 bg-accent/10 rounded-lg">
                  <span className="text-muted-foreground">الإشعارات الجديدة</span>
                  <span className="text-2xl font-bold text-accent">
                    {notifications.filter(n => !n.is_read).length}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="notifications" className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-6">
            <TabsTrigger value="notifications" className="gap-2">
              <Bell className="h-4 w-4" />
              الإشعارات
              {notifications.filter(n => !n.is_read).length > 0 && (
                <Badge variant="destructive" className="ml-2">
                  {notifications.filter(n => !n.is_read).length}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="history" className="gap-2">
              <Calendar className="h-4 w-4" />
              سجل الحضور
            </TabsTrigger>
          </TabsList>

          <TabsContent value="notifications">
            <Card>
              <CardHeader>
                <CardTitle>الإشعارات</CardTitle>
                <CardDescription>جميع التنبيهات والإشعارات الخاصة بك</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {notifications.length === 0 ? (
                    <p className="text-center text-muted-foreground py-8">
                      لا توجد إشعارات حالياً
                    </p>
                  ) : (
                    notifications.map((notification) => (
                      <div
                        key={notification.id}
                        className={`p-4 rounded-lg border ${
                          notification.is_read
                            ? "bg-muted/30 border-border"
                            : "bg-accent/5 border-accent"
                        }`}
                        onClick={() => !notification.is_read && markAsRead(notification.id)}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <Badge variant={notification.type === "attendance" ? "default" : "secondary"}>
                                {notification.type === "attendance" ? "حضور" : "درجات"}
                              </Badge>
                              {!notification.is_read && (
                                <Badge variant="destructive">جديد</Badge>
                              )}
                            </div>
                            <p className="text-foreground">{notification.message}</p>
                            <p className="text-sm text-muted-foreground mt-2">
                              {format(new Date(notification.created_at), "PPp", { locale: ar })}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="history">
            <Card>
              <CardHeader>
                <CardTitle>سجل الحضور</CardTitle>
                <CardDescription>تاريخ حضور الطالب الكامل</CardDescription>
              </CardHeader>
              <CardContent>
                {attendance.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">
                    لا يوجد سجل حضور حالياً
                  </p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>التاريخ</TableHead>
                        <TableHead>الوقت</TableHead>
                        <TableHead>الحالة</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {attendance.map((record) => (
                        <TableRow key={record.id}>
                          <TableCell>
                            {format(new Date(record.scanned_at), "PPP", { locale: ar })}
                          </TableCell>
                          <TableCell>
                            {format(new Date(record.scanned_at), "p", { locale: ar })}
                          </TableCell>
                          <TableCell>
                            <Badge variant="default">حاضر</Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default ParentDashboard;
