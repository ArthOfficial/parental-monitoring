#include <windows.h>
#include <iostream>
#include <vector>
#include <string>
#include <psapi.h>

// Exporting functions for the DLL
extern "C" {
    // 1. GDI Capture (Stealthy: No "Screen Sharing" bar/tab)
    __declspec(dllexport) BOOL CaptureScreenToBuffer(unsigned char* buffer, int* width, int* height, int* outSize) {
        HDC hScreen = GetDC(NULL);
        HDC hMemory = CreateCompatibleDC(hScreen);

        int w = GetSystemMetrics(SM_CXSCREEN);
        int h = GetSystemMetrics(SM_CYSCREEN);
        *width = w;
        *height = h;

        HBITMAP hBitmap = CreateCompatibleBitmap(hScreen, w, h);
        HBITMAP hOldBitmap = (HBITMAP)SelectObject(hMemory, hBitmap);

        // BitBlt is the "stealthy" way - it doesn't trigger the sharing notification
        BitBlt(hMemory, 0, 0, w, h, hScreen, 0, 0, SRCCOPY);

        BITMAPINFOHEADER bi;
        bi.biSize = sizeof(BITMAPINFOHEADER);
        bi.biWidth = w;
        bi.biHeight = -h; // Negative for top-down
        bi.biPlanes = 1;
        bi.biBitCount = 32;
        bi.biCompression = BI_RGB;
        bi.biSizeImage = 0;
        bi.biXPelsPerMeter = 0;
        bi.biYPelsPerMeter = 0;
        bi.biClrUsed = 0;
        bi.biClrImportant = 0;

        int size = w * h * 4;
        *outSize = size;

        if (buffer != NULL) {
            GetDIBits(hMemory, hBitmap, 0, h, buffer, (BITMAPINFO*)&bi, DIB_RGB_COLORS);
        }

        SelectObject(hMemory, hOldBitmap);
        DeleteObject(hBitmap);
        DeleteDC(hMemory);
        ReleaseDC(NULL, hScreen);

        return TRUE;
    }

    // 2. Hide Window (Stealth)
    __declspec(dllexport) void HideWindowByName(const char* windowTitle) {
        HWND hWnd = FindWindowA(NULL, windowTitle);
        if (hWnd) {
            ShowWindow(hWnd, SW_HIDE);
        }
    }

    // 3. Terminate Process (Control)
    __declspec(dllexport) BOOL TerminateProcessByName(const char* processName) {
        DWORD processes[1024], cbNeeded, cProcesses;
        if (!EnumProcesses(processes, sizeof(processes), &cbNeeded)) return FALSE;
        cProcesses = cbNeeded / sizeof(DWORD);

        for (unsigned int i = 0; i < cProcesses; i++) {
            if (processes[i] != 0) {
                TCHAR szProcessName[MAX_PATH] = TEXT("<unknown>");
                HANDLE hProcess = OpenProcess(PROCESS_QUERY_INFORMATION | PROCESS_VM_READ | PROCESS_TERMINATE, FALSE, processes[i]);
                if (NULL != hProcess) {
                    HMODULE hMod;
                    DWORD cbNeededMod;
                    if (EnumProcessModules(hProcess, &hMod, sizeof(hMod), &cbNeededMod)) {
                        GetModuleBaseName(hProcess, hMod, szProcessName, sizeof(szProcessName) / sizeof(TCHAR));
                        if (_stricmp(szProcessName, processName) == 0) {
                            TerminateProcess(hProcess, 0);
                            CloseHandle(hProcess);
                            return TRUE;
                        }
                    }
                    CloseHandle(hProcess);
                }
            }
        }
        return FALSE;
    }

    // 4. Utility: Notification
    __declspec(dllexport) void ShowNotification(const char* title, const char* message) {
        MessageBoxA(NULL, message, title, MB_OK | MB_ICONINFORMATION);
    }
}

BOOL APIENTRY DllMain(HMODULE hModule, DWORD ul_reason_for_call, LPVOID lpReserved) {
    return TRUE;
}
