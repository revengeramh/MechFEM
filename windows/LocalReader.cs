using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Windows.Media.Ocr;
using Windows.Graphics.Imaging;
using Windows.Storage.Streams;
using Windows.Globalization;

static class LocalReader {
    static async Task<T> ReadResult<T>(Windows.Foundation.IAsyncOperation<T> op) {
        for(int i=0;op.Status==Windows.Foundation.AsyncStatus.Started;i++) {
            if(i>1500) {op.Cancel();throw new TimeoutException();}
            await Task.Delay(15);
        }
        return op.GetResults();
    }
    public static async Task<string> Read(string encoded) {
        var reader = OcrEngine.TryCreateFromLanguage(new Language("en-US")) ?? OcrEngine.TryCreateFromUserProfileLanguages();
        if (reader == null) return "{\"error\":\"ocr\"}";
        using (var stream = new InMemoryRandomAccessStream()) {
            using (var writer = new DataWriter(stream)) {
                writer.WriteBytes(Convert.FromBase64String(encoded));
                await ReadResult<uint>(writer.StoreAsync());
                writer.DetachStream();
            }
            stream.Seek(0);
            var decoder = await ReadResult<BitmapDecoder>(BitmapDecoder.CreateAsync(stream));
            using (var bitmap = await ReadResult<SoftwareBitmap>(decoder.GetSoftwareBitmapAsync(BitmapPixelFormat.Bgra8,BitmapAlphaMode.Ignore))) {
                var result = await ReadResult<OcrResult>(reader.RecognizeAsync(bitmap));
                var lines = new List<object>();
                foreach(var line in result.Lines) {
                    foreach(var w in line.Words) {
                        var r = w.BoundingRect;
                        lines.Add(new {text=w.Text, x=r.X, y=r.Y, w=r.Width, h=r.Height});
                    }
                }
                return new System.Web.Script.Serialization.JavaScriptSerializer().Serialize(new {text=result.Text,words=lines});
            }
        }
    }
}
