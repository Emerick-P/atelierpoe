# Copie la zone du coffre depuis la fenetre de Path of Exile 2 et l'envoie a service.js.
# Passif : lit l'image affichee par la fenetre, rien d'autre. Ni memoire du jeu, ni touche, ni clic, ni fichier ecrit.
$ErrorActionPreference = 'Stop'
Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @'
using System;
using System.Drawing;
using System.Drawing.Imaging;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;

public static class CaptureCoffre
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
    static void Entete(int etat, int x, int y, int w, int h, int rw, int rh, int methode)
    {
        int[] v = { 0x46464F43, etat, x, y, w, h, rw, rh, methode };
        byte[] b = new byte[v.Length * 4];
        Buffer.BlockCopy(v, 0, b, 0, b.Length);
        sortie.Write(b, 0, b.Length);
    }

    // zx, zy, zw, zh : zone voulue pour un jeu de 1440 px de haut
    public static void Boucle(int zx, int zy, int zw, int zh)
    {
        try { SetThreadDpiAwarenessContext(new IntPtr(-4)); } catch { }
        sortie = Console.OpenStandardOutput();
        byte[] avant = null, px = null;
        Bitmap bmp = null;
        StringBuilder titre = new StringBuilder(64);
        while (true)
        {
            IntPtr f = GetForegroundWindow();
            titre.Length = 0;
            GetWindowText(f, titre, 64);
            RECT r;
            if (titre.ToString() != "Path of Exile 2" || !GetClientRect(f, out r) || r.B < 400)
            {
                Entete(0, 0, 0, 0, 0, 0, 0, 0); sortie.Flush();
                Thread.Sleep(600); continue;
            }
            POINT o = new POINT(); ClientToScreen(f, ref o);
            double k = r.B / 1440.0;
            int x = (int)Math.Round(zx * k), y = (int)Math.Round(zy * k);
            int w = Math.Min((int)Math.Round(zw * k), r.R - x), h = Math.Min((int)Math.Round(zh * k), r.B - y);
            if (bmp == null || bmp.Width != r.R || bmp.Height != r.B)
            {
                if (bmp != null) bmp.Dispose();
                bmp = new Bitmap(r.R, r.B, PixelFormat.Format24bppRgb);
            }
            int n = w * h * 3, methode = 1;
            if (px == null || px.Length != n) { px = new byte[n]; avant = null; }
            bool ok;
            using (Graphics g = Graphics.FromImage(bmp))
            {
                IntPtr dc = g.GetHdc();
                try { ok = PrintWindow(f, dc, 3); } finally { g.ReleaseHdc(dc); }
            }
            if (ok) Copier(bmp, x, y, w, h, px);
            if (!ok || Noir(px))
            {
                methode = 2;
                using (Graphics g = Graphics.FromImage(bmp)) g.CopyFromScreen(o.X + x, o.Y + y, x, y, new Size(w, h));
                Copier(bmp, x, y, w, h, px);
            }
            bool pareil = avant != null;
            if (pareil) for (int i = 0; i < n; i++) if (px[i] != avant[i]) { pareil = false; break; }
            Entete(pareil ? 2 : 1, o.X, o.Y, r.R, r.B, w, h, methode);
            if (!pareil)
            {
                sortie.Write(px, 0, n);
                byte[] t = avant == null ? new byte[n] : avant; avant = px; px = t;
            }
            sortie.Flush();
            Thread.Sleep(350);
        }
    }

    static void Copier(Bitmap b, int x, int y, int w, int h, byte[] px)
    {
        BitmapData d = b.LockBits(new Rectangle(x, y, w, h), ImageLockMode.ReadOnly, PixelFormat.Format24bppRgb);
        try { for (int i = 0; i < h; i++) Marshal.Copy(new IntPtr(d.Scan0.ToInt64() + (long)i * d.Stride), px, i * w * 3, w * 3); }
        finally { b.UnlockBits(d); }
    }

    static bool Noir(byte[] px) { for (int i = 0; i < px.Length; i += 97) if (px[i] > 12) return false; return true; }
}
'@
[CaptureCoffre]::Boucle([int]$args[0], [int]$args[1], [int]$args[2], [int]$args[3])
