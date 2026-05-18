use regex::Regex;

use crate::types::JobSource;

#[derive(Debug, Clone)]
pub struct ClassifiedUrl {
    pub url: String,
    pub provider: String,
}

pub fn classify_url(input: &str) -> Option<ClassifiedUrl> {
    let s = input.trim();
    if s.is_empty() {
        return None;
    }
    let provider = if Regex::new(r"(?i)youtube\.com|youtu\.be").unwrap().is_match(s) {
        "youtube"
    } else if Regex::new(r"(?i)meet\.google\.com").unwrap().is_match(s) {
        "meet"
    } else if Regex::new(r"(?i)facebook\.com|fb\.watch").unwrap().is_match(s) {
        "facebook"
    } else if Regex::new(r"^(?i)https?://").unwrap().is_match(s) {
        "other"
    } else {
        return None;
    };
    Some(ClassifiedUrl {
        url: s.to_string(),
        provider: provider.to_string(),
    })
}

pub fn provider_from_source(source: &JobSource) -> &'static str {
    match source {
        JobSource::File { .. } => "file",
        JobSource::Url { provider, .. } => match provider.as_deref() {
            Some("youtube") => "youtube",
            Some("meet") => "meet",
            Some("facebook") => "facebook",
            _ => "other",
        },
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn classifies_known_providers() {
        assert_eq!(classify_url("https://youtu.be/abc").unwrap().provider, "youtube");
        assert_eq!(classify_url("https://www.youtube.com/watch?v=x").unwrap().provider, "youtube");
        assert_eq!(classify_url("https://meet.google.com/abc-def-ghi").unwrap().provider, "meet");
        assert_eq!(classify_url("https://www.facebook.com/x").unwrap().provider, "facebook");
        assert_eq!(classify_url("https://fb.watch/x").unwrap().provider, "facebook");
        assert_eq!(classify_url("https://example.com").unwrap().provider, "other");
        assert!(classify_url("/Users/me/foo.mp4").is_none());
        assert!(classify_url("").is_none());
    }
}
