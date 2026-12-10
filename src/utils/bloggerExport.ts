import { PortfolioData } from '../types/portfolio';

function escapeCdata(str: string): string {
  const cdataEnd = String.fromCharCode(93, 93, 62);
  const replacement = String.fromCharCode(
    93, 93, 93, 93, 62, 60, 33, 91, 67, 68, 65, 84, 65, 91, 93, 93, 62
  );
  return str.split(cdataEnd).join(replacement);
}

function escapeScriptJson(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c').replace(/>/g, '\\u003e');
}

export function splicePortfolioIntoBloggerXml(
  templateXml: string,
  nextData: PortfolioData
): string {
  const startMarker = '/*BLOGGER_PORTFOLIO_DATA*/';
  const endMarker = '/*END_BLOGGER_PORTFOLIO_DATA*/';
  const startIdx = templateXml.indexOf(startMarker);
  const endIdx = templateXml.indexOf(endMarker);
  if (startIdx === -1 || endIdx === -1 || endIdx <= startIdx) {
    return templateXml;
  }

  const cleanData: PortfolioData = structuredClone(nextData);
  if (cleanData.profile.brandLogoUrl?.startsWith('/')) {
    cleanData.profile.brandLogoUrl = '';
  }
  if (cleanData.profile.achievementImageUrl?.startsWith('/')) {
    cleanData.profile.achievementImageUrl = '';
  }
  if (cleanData.profile.originalPdfUrl?.startsWith('/')) {
    cleanData.profile.originalPdfUrl = '';
  }
  cleanData.projects = (cleanData.projects || []).map((proj) => ({
    ...proj,
    imageUrl: proj.imageUrl?.startsWith('/') ? '' : proj.imageUrl,
  }));

  const replacement = startMarker + escapeScriptJson(cleanData);
  return (
    templateXml.slice(0, startIdx) +
    replacement +
    templateXml.slice(endIdx)
  );
}

export interface CompiledBloggerThemeInput {
  compiledCss: string;
  compiledJs: string;
  initialData: PortfolioData;
  embeddedPortraitDataUri?: string;
  embeddedAboutPortraitDataUri?: string;
  embeddedAchievementPortraitDataUri?: string;
  embeddedPdfDataUri?: string;
  embeddedFaviconDataUri?: string;
}

function sanitizeImageDataUri(uri?: string): string {
  return uri && /^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(uri) ? uri : '';
}

function sanitizePdfDataUri(uri?: string): string {
  return uri && /^data:application\/pdf;base64,[A-Za-z0-9+/=]+$/i.test(uri) ? uri : '';
}

export function buildCompiledBloggerThemeXml({
  compiledCss,
  compiledJs,
  initialData,
  embeddedPortraitDataUri,
  embeddedAboutPortraitDataUri,
  embeddedAchievementPortraitDataUri,
  embeddedPdfDataUri,
  embeddedFaviconDataUri,
}: CompiledBloggerThemeInput): string {
  const dataCopy: PortfolioData = structuredClone(initialData);
  if (dataCopy.profile.brandLogoUrl?.startsWith('/')) {
    dataCopy.profile.brandLogoUrl = '';
  }
  if (dataCopy.profile.portraitUrl?.startsWith('/')) {
    dataCopy.profile.portraitUrl = '';
  }
  if (dataCopy.profile.aboutImageUrl?.startsWith('/')) {
    dataCopy.profile.aboutImageUrl = '';
  }
  if (dataCopy.profile.achievementImageUrl?.startsWith('/')) {
    dataCopy.profile.achievementImageUrl = '';
  }
  if (dataCopy.profile.originalPdfUrl?.startsWith('/')) {
    dataCopy.profile.originalPdfUrl = '';
  }
  dataCopy.projects = (dataCopy.projects || []).map((proj) => ({
    ...proj,
    imageUrl: proj.imageUrl?.startsWith('/') ? '' : proj.imageUrl,
  }));

  const rawFavicon =
    embeddedFaviconDataUri ||
    embeddedPortraitDataUri ||
    (dataCopy.profile.portraitUrl?.startsWith('http') ? dataCopy.profile.portraitUrl : '');
  const safeFavicon =
    /^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(rawFavicon) ||
    /^https?:\/\//i.test(rawFavicon)
      ? rawFavicon
      : '';
  const safeFaviconXmlAttr = safeFavicon
    .replace(/&/g, '&amp;')
    .replace(/'/g, '&apos;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  const safePortraitJson = escapeScriptJson(sanitizeImageDataUri(embeddedPortraitDataUri));
  const safeAboutPortraitJson = escapeScriptJson(sanitizeImageDataUri(embeddedAboutPortraitDataUri));
  const safeAchievementPortraitJson = escapeScriptJson(
    sanitizeImageDataUri(embeddedAchievementPortraitDataUri)
  );
  const safeDefaultPdfJson = escapeScriptJson(sanitizePdfDataUri(embeddedPdfDataUri));
  const safeDataJson = escapeScriptJson(dataCopy);
  const safeCss = escapeCdata(compiledCss).replace(/<\/style/gi, '<\\/style');
  const safeJs = escapeCdata(compiledJs).replace(/<\/script/gi, '\\x3c/script');

  return `<?xml version="1.0" encoding="UTF-8" ?>
<!DOCTYPE html>
<html b:css='false' b:defaultwidgetversion='2' b:layoutsVersion='3' b:responsive='true' expr:dir='data:blog.languageDirection' lang='en' class='dark' xmlns='http://www.w3.org/1999/xhtml' xmlns:b='http://www.google.com/2005/gml/b' xmlns:data='http://www.google.com/2005/gml/data' xmlns:expr='http://www.google.com/2005/gml/expr'>
<head>
  <meta charset='UTF-8'/>
  <meta content='width=device-width, initial-scale=1.0' name='viewport'/>
  <title><data:blog.pageTitle/></title>
  <b:include data='blog' name='all-head-content'/>
${
  safeFaviconXmlAttr
    ? `  <link href='${safeFaviconXmlAttr}' id='custom-tab-favicon' rel='icon' type='image/jpeg'/>
  <script>//<![CDATA[
    (function () {
      var primary = document.getElementById('custom-tab-favicon');
      var iconHref = primary ? primary.getAttribute('href') : '';
      if (!iconHref) return;
      var links = document.querySelectorAll("link[rel*='icon']");
      for (var i = 0; i < links.length; i++) {
        if (links[i] !== primary) {
          links[i].parentNode && links[i].parentNode.removeChild(links[i]);
        }
      }
      ['shortcut icon', 'apple-touch-icon'].forEach(function (relName) {
        var extra = document.createElement('link');
        extra.rel = relName;
        extra.type = 'image/jpeg';
        extra.href = iconHref;
        document.head.appendChild(extra);
      });
    })();
  //]]></script>`
    : ''
}
  <link href='https://fonts.googleapis.com' rel='preconnect'/>
  <link crossorigin='anonymous' href='https://fonts.gstatic.com' rel='preconnect'/>
  <link href='https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,600;12..96,700;12..96,800&amp;family=JetBrains+Mono:wght@400;500&amp;family=Plus+Jakarta+Sans:wght@400;500;600;700&amp;display=swap' rel='stylesheet'/>

  <b:skin><![CDATA[
    /* Portfolio Theme Layout Skin */
  ]]></b:skin>

  <style type='text/css'>/*<![CDATA[*/
${safeCss}
  /*]]>*/</style>

  <script>//<![CDATA[
    (function () {
      try {
        var saved = localStorage.getItem('portfolio_theme_v3');
        if (saved === 'light') {
          document.documentElement.classList.remove('dark');
        } else {
          document.documentElement.classList.add('dark');
        }
      } catch (e) {}
    })();
    window.__IS_BLOGGER_THEME__ = true;
    window.__BLOGGER_PORTRAIT_DATA_URI__ = ${safePortraitJson};
    window.__BLOGGER_ABOUT_PORTRAIT_DATA_URI__ = ${safeAboutPortraitJson};
    window.__BLOGGER_ACHIEVEMENT_PORTRAIT_DATA_URI__ = ${safeAchievementPortraitJson};
    window.__BLOGGER_DEFAULT_PDF_DATA_URI__ = ${safeDefaultPdfJson};
    window.__DEFAULT_PORTFOLIO_OVERRIDE__ = /*BLOGGER_PORTFOLIO_DATA*/${safeDataJson}/*END_BLOGGER_PORTFOLIO_DATA*/;
  //]]></script>
</head>
<body class='bg-[#F6F6FB] text-[#14122B] dark:bg-[#070514] dark:text-[#F4F3FF] antialiased selection:bg-violet-600 selection:text-white'>
  <div id='root'></div>

  <div style='display:none;'>
    <b:section id='main-blogger-section' showaddelement='yes'/>
  </div>

  <script type='module'>//<![CDATA[
${safeJs}
  //]]></script>
</body>
</html>`;
}
