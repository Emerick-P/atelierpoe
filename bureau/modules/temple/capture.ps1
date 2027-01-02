# Copie l'image du jeu et l'envoie a service.js. Temple ferme : petite image (360 px de haut), une fois par seconde, juste de quoi voir si la console s'ouvre.
# Temple ouvert (service.js ecrit "1" dans un petit fichier) : image de 1080 px de haut au plus, deux fois par seconde, pour lire les salles.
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

public static class CaptureTemple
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

    static string Lire(string f) { try { return File.Exists(f) ? File.ReadAllText(f).Trim() : ""; } catch { return ""; } }

    public static void Boucle(string ordre)
    {
        try { SetThreadDpiAwarenessContext(new IntPtr(-4)); } catch { }
        sortie = Console.OpenStandardOutput();
        byte[] avant = null, px = null;
        Bitmap bmp = null, petit = null;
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
                avant = null; Thread.Sleep(700); continue;
            }
            POINT o = new POINT(); ClientToScreen(f, ref o);
            bool grande = Lire(ordre) == "1";
            int rh = grande ? Math.Min(1080, r.B) : 360, rw = (int)Math.Round(r.R * (double)rh / r.B), n = rw * rh * 3, methode = 1;
            if (bmp == null || bmp.Width != r.R || bmp.Height != r.B)
            {
                if (bmp != null) bmp.Dispose();
                bmp = new Bitmap(r.R, r.B, PixelFormat.Format24bppRgb);
            }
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
            if (ok) Copier(bmp, petit, 0, 0, r.R, r.B, px);
            if (!ok || Noir(px))
            {
                methode = 2;
                using (Graphics g = Graphics.FromImage(bmp)) g.CopyFromScreen(o.X, o.Y, 0, 0, new Size(r.R, r.B));
                Copier(bmp, petit, 0, 0, r.R, r.B, px);
            }
            bool pareil = avant != null;
            if (pareil) for (int i = 0; i < n; i++) if (px[i] != avant[i]) { pareil = false; break; }
            Entete(pareil ? 2 : 1, o.X, o.Y, r.R, r.B, rw, rh, methode, grande ? 1 : 0);
            if (!pareil)
            {
                sortie.Write(px, 0, n);
                byte[] t = avant == null ? new byte[n] : avant; avant = px; px = t;
            }
            sortie.Flush();
            /* la console peut s'ouvrir entre deux petites images : on regarde l'ordre souvent */
            for (int a = 0; a < (grande ? 4 : 9); a++) { Thread.Sleep(100); if (!grande && Lire(ordre) == "1") break; }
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
[CaptureTemple]::Boucle([string]$args[0])
