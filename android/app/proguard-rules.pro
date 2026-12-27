# WebView JS bridge must remain accessible from JavaScript.
-keepclassmembers class com.kodo.astro.MainActivity$AstroBridge {
    public *;
}
