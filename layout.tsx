import './globals.css'
export const metadata={title:'Daily Expenses',appleWebApp:{capable:true,title:'Expenses'},icons:{apple:'/icon-180.png'}}
export const viewport={width:'device-width',initialScale:1,viewportFit:'cover' as const,themeColor:'#4f46e5'}
export default function Layout({children}){return <html lang="en" suppressHydrationWarning><head><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Kantumruy+Pro:wght@400;700&display=swap"/></head><body className="bg-slate-100 text-slate-900 dark:bg-slate-900 dark:text-slate-100">{children}</body></html>}
