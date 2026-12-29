# Copie la bande de l'ecran ou s'ouvre la fenetre Faveurs de Ritual et l'envoie a service.js, reduite comme si le jeu faisait 720 px de haut.
# Quand service.js a trouve la fenetre, il ecrit sa position dans un petit fichier : la grille est alors envoyee aussi en taille 1440, pour lire les chiffres.
# Passif : lit l'image affichee par la fenetre, rien d'autre. Ni memoire du jeu, ni touche, ni clic, ni fichier ecrit.
$ErrorActionPreference = 'Stop'
Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @'
using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;

public static class CaptureRituel
{
    [StructLayout(LayoutKind.Sequential)] struct RECT { public int L, T, R, B; }
    [StructLayout(LayoutKind.Sequential)] struct POINT { public int X, Y; }
    [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
    [DllImport("user32.dll")] static extern bool GetClientRect(IntPtr h, out RECT r);
    [DllImport("user32.dll")] static extern bool ClientToScreen(IntPtr h, ref POINT p);
    [DllImport("user32.dll")] static extern bool PrintWindow(IntPtr h, IntPtr dc, uint f);
    [DllImport("user32.dll")] static extern IntPtr SetThreadDpiAwarenessContext(IntPtr c);

    static Stream sortie;
    static void Entete(int etat, int x, int y, int w, int h, int rw, int rh, int methode, int fin)
    {
        int[] v = { 0x46464F43, etat, x, y, w, h, rw, rh, methode, fin };
        byte[] b = new byte[v.Length * 4];
        Buffer.BlockCopy(v, 0, b, 0, b.Length);
        sortie.Write(b, 0, b.Length);
    }

    // position de la grille : "x y", pour un jeu de 1440 px de haut ; vide si la fenetre est fermee
    static string Lire(string f) { try { return File.Exists(f) ? File.ReadAllText(f).Trim() : ""; } catch { return ""; } }

    // zy, zh : bande voulue, sur toute la largeur, pour un jeu de 1440 px de haut
    public static void Boucle(int zy, int zh, string zone, int fw, int fh)
    {
        try { SetThreadDpiAwarenessContext(new IntPtr(-4)); } catch { }
        sortie = Console.OpenStandardOutput();
        byte[] avant = null, px = null, fin = new byte[fw * fh * 3];
        string dernier = "";
        Bitmap bmp = null, petit = null, grille = new Bitmap(fw, fh, PixelFormat.Format24bppRgb);
        StringBuilder titre = new StringBuilder(64);
        while (true)
        {
            IntPtr f = GetForegroundWindow();
            titre.Length = 0;
            GetWindowText(f, titre, 64);
            RECT r;
            if (titre.ToString() != "Path of Exile 2" || !GetClientRect(f, out r) || r.B < 400)
            {
                Entete(0, 0, 0, 0, 0, 0, 0, 0, 0); sortie.Flush();
                Thread.Sleep(600); continue;
            }
            POINT o = new POINT(); ClientToScreen(f, ref o);
            double k = r.B / 1440.0;
            int y = (int)Math.Round(zy * k), h = (int)Math.Round(zh * k), w = r.R;
            int rh = zh / 2, rw = (int)Math.Round(w * 720.0 / r.B);
            if (bmp == null || bmp.Width != r.R || bmp.Height != r.B)
            {
                if (bmp != null) bmp.Dispose();
                bmp = new Bitmap(r.R, r.B, PixelFormat.Format24bppRgb);
            }
            int n = rw * rh * 3, methode = 1;
            if (petit == null || petit.Width != rw || petit.Height != rh)
            {
                if (petit != null) petit.Dispose();
                petit = new Bitmap(rw, rh, PixelFormat.Format24bppRgb);
            }
            if (px == null || px.Length != n) { px = new byte[n]; avant = null; }
            bool ok;
            using (Graphics g = Graphics.FromImage(bmp))
            {
                IntPtr dc = g.GetHdc();
                try { ok = PrintWindow(f, dc, 3); } finally { g.ReleaseHdc(dc); }
            }
            if (ok) Copier(bmp, petit, 0, y, w, h, px);
            if (!ok || Noir(px))
            {
                methode = 2;
                using (Graphics g = Graphics.FromImage(bmp)) g.CopyFromScreen(o.X, o.Y + y, 0, y, new Size(w, h));
                Copier(bmp, petit, 0, y, w, h, px);
            }
            bool pareil = avant != null;
            if (pareil) for (int i = 0; i < n; i++) if (px[i] != avant[i]) { pareil = false; break; }
            string z = Lire(zone);
            if (z != dernier) { dernier = z; pareil = false; }
            string[] p = z.Split(' ');
            int gx, gy, avec = 0;
            if (!pareil && p.Length == 2 && int.TryParse(p[0], out gx) && int.TryParse(p[1], out gy))
            {
                Copier(bmp, grille, (float)(gx * k), (float)(gy * k), (float)(fw * k), (float)(fh * k), fin);
                avec = 1;
            }
            Entete(pareil ? 2 : 1, o.X, o.Y, r.R, r.B, rw, rh, methode, avec);
            if (!pareil)
            {
                sortie.Write(px, 0, n);
                if (avec == 1) sortie.Write(fin, 0, fin.Length);
                byte[] t = avant == null ? new byte[n] : avant; avant = px; px = t;
            }
            sortie.Flush();
            Thread.Sleep(350);
        }
    }

    // met le rectangle de b a la taille de p, puis copie ses points
    static void Copier(Bitmap b, Bitmap p, float x, float y, float w, float h, byte[] px)
    {
        using (Graphics g = Graphics.FromImage(p))
        {
            g.CompositingMode = CompositingMode.SourceCopy;
            g.InterpolationMode = InterpolationMode.HighQualityBilinear;
            g.PixelOffsetMode = PixelOffsetMode.HighQuality;
            g.DrawImage(b, new Rectangle(0, 0, p.Width, p.Height), x, y, w, h, GraphicsUnit.Pixel);
        }
        BitmapData d = p.LockBits(new Rectangle(0, 0, p.Width, p.Height), ImageLockMode.ReadOnly, PixelFormat.Format24bppRgb);
        try { for (int i = 0; i < p.Height; i++) Marshal.Copy(new IntPtr(d.Scan0.ToInt64() + (long)i * d.Stride), px, i * p.Width * 3, p.Width * 3); }
        finally { p.UnlockBits(d); }
    }

    static bool Noir(byte[] px) { for (int i = 0; i < px.Length; i += 97) if (px[i] > 12) return false; return true; }
}
'@
[CaptureRituel]::Boucle([int]$args[0], [int]$args[1], [string]$args[2], [int]$args[3], [int]$args[4])
