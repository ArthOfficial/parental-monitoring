# How to Build and Use NativeBridge.dll (Stealth Edition)

This DLL provides **Stealth Screen Capture** (no "Screen Sharing" bar) and system management tools.

## 1. Why this DLL?
- **GDI BitBlt Capture**: Unlike standard screen sharing, this method does NOT trigger the Windows "You are sharing your screen" notification tab.
- **Stealth**: Includes functions to hide windows and manage processes silently.

## 2. How to Build
Since a compiler is not in the system path, you must run this command on your machine (where you have Visual Studio or MinGW installed):

### Option A: Using Visual Studio (Developer Command Prompt)
```bash
cl.exe /LD /O2 main.cpp /Fe:NativeBridge.dll user32.lib gdi32.lib psapi.lib
```

### Option B: Using MinGW (g++)
```bash
g++ -shared -o NativeBridge.dll main.cpp -luser32 -lgdi32 -lpsapi
```

## 3. Exported Functions
- `BOOL CaptureScreenToBuffer(unsigned char* buffer, int* width, int* height, int* outSize)`: Captures the screen stealthily into a raw RGBA buffer.
- `void HideWindowByName(const char* windowTitle)`: Hides a window (e.g., your server console).
- `BOOL TerminateProcessByName(const char* processName)`: Kills a process by its name (e.g., `taskmgr.exe`).

## 4. Integration with your EXE
In your C# or C++ application, you can load `NativeBridge.dll` and call these functions.

### C# Example:
```csharp
[DllImport("NativeBridge.dll")]
public static extern bool CaptureScreenToBuffer(IntPtr buffer, ref int width, ref int height, ref int outSize);
```
