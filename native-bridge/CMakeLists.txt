cmake_minimum_required(VERSION 3.10)
project(NativeBridge)

set(CMAKE_CXX_STANDARD 17)

# Create a shared library (DLL on Windows)
add_library(NativeBridge SHARED main.cpp)

# Ensure it's named NativeBridge.dll
set_target_properties(NativeBridge PROPERTIES PREFIX "")
