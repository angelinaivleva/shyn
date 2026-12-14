@REM Minimal Maven Wrapper for Windows (cmd / PowerShell): downloads the pinned
@REM Maven distribution into %USERPROFILE%\.m2\wrapper and runs it.
@echo off
setlocal
set "BASEDIR=%~dp0"
for /f "tokens=1,* delims==" %%a in ('findstr /b "distributionUrl=" "%BASEDIR%.mvn\wrapper\maven-wrapper.properties"') do set "URL=%%b"
for %%f in ("%URL%") do set "ZIP_NAME=%%~nxf"
set "DIST_NAME=%ZIP_NAME:-bin.zip=%"
set "WRAPPER_HOME=%USERPROFILE%\.m2\wrapper\dists"
set "MAVEN_HOME=%WRAPPER_HOME%\%DIST_NAME%"
if not exist "%MAVEN_HOME%\bin\mvn.cmd" (
  if not exist "%WRAPPER_HOME%" mkdir "%WRAPPER_HOME%"
  echo Downloading %URL%
  powershell -NoProfile -Command "$ProgressPreference='SilentlyContinue'; Invoke-WebRequest -Uri '%URL%' -OutFile '%WRAPPER_HOME%\%ZIP_NAME%'; Expand-Archive -Force '%WRAPPER_HOME%\%ZIP_NAME%' '%WRAPPER_HOME%'; Remove-Item '%WRAPPER_HOME%\%ZIP_NAME%'"
)
call "%MAVEN_HOME%\bin\mvn.cmd" -f "%BASEDIR%pom.xml" %*
endlocal
