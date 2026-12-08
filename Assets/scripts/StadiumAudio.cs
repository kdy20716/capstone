using UnityEngine;

/// <summary>
/// 경기장 BGM / 관중 함성·박수 / 호루라기를 관리.
/// 클립은 Assets/Resources/StadiumAudio/ 에서 자동 로드 (tools/generate_stadium_audio.py 로 생성한 오리지널 합성음).
/// GameManager 가 Start 에서 Ensure() 로 생성하므로 씬에 따로 배치할 필요 없음.
/// </summary>
public class StadiumAudio : MonoBehaviour
{
    public static StadiumAudio Instance { get; private set; }

    [Header("Volumes")]
    [Range(0f, 1f)] public float masterVolume = 1f;
    [Range(0f, 1f)] public float menuBgmVolume = 0.5f;
    [Range(0f, 1f)] public float matchBgmVolume = 0.28f;
    [Range(0f, 1f)] public float matchAmbienceVolume = 0.35f;
    [Range(0f, 1f)] public float sfxVolume = 1f;

    private AudioSource bgmSource;
    private AudioSource ambienceSource;
    private AudioSource sfxSource;

    private AudioClip bgm, ambience, whistleShort, whistleLong, whistleTriple, cheer, applause, ooh, aww, fanfare;

    private float bgmTarget, ambienceTarget;
    private float lastOohTime = -10f;

    public static StadiumAudio Ensure()
    {
        if (Instance != null) return Instance;
        var existing = Object.FindFirstObjectByType<StadiumAudio>();
        if (existing != null) return existing;
        var go = new GameObject("StadiumAudio");
        return go.AddComponent<StadiumAudio>();
    }

    void Awake()
    {
        if (Instance != null && Instance != this) { Destroy(gameObject); return; }
        Instance = this;

        bgm = Load("bgm_stadium");
        ambience = Load("crowd_ambience_loop");
        whistleShort = Load("whistle_short");
        whistleLong = Load("whistle_long");
        whistleTriple = Load("whistle_triple");
        cheer = Load("crowd_cheer");
        applause = Load("crowd_applause");
        ooh = Load("crowd_ooh");
        aww = Load("crowd_aww");
        fanfare = Load("fanfare_victory");

        bgmSource = CreateSource("BGM", bgm, true);
        ambienceSource = CreateSource("CrowdAmbience", ambience, true);
        sfxSource = CreateSource("StadiumSFX", null, false);

        bgmSource.volume = 0f;
        ambienceSource.volume = 0f;
        if (bgm != null) bgmSource.Play();
        if (ambience != null) ambienceSource.Play();
    }

    void OnDestroy()
    {
        if (Instance == this) Instance = null;
    }

    private static AudioClip Load(string name)
    {
        var clip = Resources.Load<AudioClip>("StadiumAudio/" + name);
        if (clip == null) Debug.LogWarning("[StadiumAudio] missing clip: Resources/StadiumAudio/" + name);
        return clip;
    }

    private AudioSource CreateSource(string name, AudioClip clip, bool loop)
    {
        var go = new GameObject(name);
        go.transform.SetParent(transform, false);
        var src = go.AddComponent<AudioSource>();
        src.clip = clip;
        src.loop = loop;
        src.playOnAwake = false;
        src.spatialBlend = 0f; // 2D: 경기장 전체에 깔리는 소리
        src.priority = loop ? 64 : 96;
        return src;
    }

    void Update()
    {
        // 부드러운 볼륨 전환 (일시정지/슬로모션과 무관하게 현실 시간 기준)
        float k = 1f - Mathf.Exp(-Time.unscaledDeltaTime * 3f);
        if (bgmSource != null) bgmSource.volume = Mathf.Lerp(bgmSource.volume, bgmTarget * masterVolume, k);
        if (ambienceSource != null) ambienceSource.volume = Mathf.Lerp(ambienceSource.volume, ambienceTarget * masterVolume, k);
    }

    private void Play(AudioClip clip, float volume, float pitchJitter = 0.03f)
    {
        if (clip == null || sfxSource == null) return;
        // 같은 소스의 pitch 를 바꾸면 이미 재생 중인 소리까지 바뀌므로, 피치 변화가 필요하면 전용 소스 사용
        if (pitchJitter > 0f)
        {
            var src = GetVariationSource();
            src.pitch = 1f + Random.Range(-pitchJitter, pitchJitter);
            src.PlayOneShot(clip, volume * sfxVolume * masterVolume);
            return;
        }
        sfxSource.PlayOneShot(clip, volume * sfxVolume * masterVolume);
    }

    private AudioSource[] variationSources;
    private int variationIndex;

    private AudioSource GetVariationSource()
    {
        if (variationSources == null)
        {
            variationSources = new AudioSource[4];
            for (int i = 0; i < variationSources.Length; i++) variationSources[i] = CreateSource("CrowdVar" + i, null, false);
        }
        variationIndex = (variationIndex + 1) % variationSources.Length;
        return variationSources[variationIndex];
    }

    // ------------------------------------------------------------------ 게임 이벤트
    public void EnterMenu()
    {
        bgmTarget = menuBgmVolume;
        ambienceTarget = 0.12f;
        if (ambienceSource != null) ambienceSource.UnPause();
    }

    public void MatchStart()
    {
        bgmTarget = matchBgmVolume;
        ambienceTarget = matchAmbienceVolume;
        if (ambienceSource != null) ambienceSource.UnPause();
        Play(whistleLong, 0.75f, 0f);
    }

    public void SetPaused(bool paused)
    {
        if (paused)
        {
            bgmTarget = matchBgmVolume * 0.6f;
            if (ambienceSource != null) ambienceSource.Pause();
        }
        else
        {
            bgmTarget = matchBgmVolume;
            if (ambienceSource != null) ambienceSource.UnPause();
        }
    }

    public void PointWon(bool byPlayer, int rallyLength, bool powerWinner)
    {
        Play(whistleShort, 0.55f, 0f);
        if (byPlayer)
        {
            float excite = Mathf.Clamp01(0.55f + rallyLength * 0.04f + (powerWinner ? 0.25f : 0f));
            Play(cheer, excite);
            Play(applause, 0.55f);
        }
        else
        {
            Play(aww, 0.55f);
        }
    }

    // 박수/환호는 플레이어가 득점했을 때만
    public void GameWon(bool byPlayer)
    {
        if (!byPlayer) return;
        Play(applause, 0.85f);
        Play(cheer, 0.9f);
    }

    public void MatchOver(bool victory)
    {
        bgmTarget = menuBgmVolume * 0.7f;
        Play(whistleTriple, 0.75f, 0f);
        if (victory)
        {
            Play(fanfare, 0.9f, 0f);
            Play(cheer, 1f);
            Play(applause, 1f);
        }
        else
        {
            Play(aww, 0.7f);
        }
    }

    public void PowerShot()
    {
        if (Time.unscaledTime - lastOohTime < 1.2f) return;
        lastOohTime = Time.unscaledTime;
        Play(ooh, 0.85f);
    }

    public void PowerBounce()
    {
        // 득점 전이므로 박수/환호 없음 (득점 시 PointWon에서 재생)
    }

    public void RallyMilestone(int rallyLength)
    {
        Play(ooh, Mathf.Clamp01(0.35f + rallyLength * 0.02f));
    }
}
