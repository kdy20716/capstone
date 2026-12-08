using UnityEngine;
using UnityEngine.InputSystem;
using UnityEngine.InputSystem.XR;

/// <summary>
/// XR Origin 의 TrackedPoseDriver 입력(위치/회전/추적상태)이 비어 있으면
/// 표준 XR 바인딩을 런타임에 연결합니다.
/// (현재 씬의 Main Camera / Left·Right Controller 는 Input Action 참조가 끊겨 있어
///  실제 헤드셋·XR Interaction Simulator 모두 머리/손 움직임이 반영되지 않았음)
/// 참조가 정상인 경우에는 아무것도 바꾸지 않습니다.
/// </summary>
public static class XRTrackingInputFix
{
    public static void Apply(GameObject rig)
    {
        if (rig == null) return;
        foreach (var tpd in rig.GetComponentsInChildren<TrackedPoseDriver>(true))
        {
            string device = null;
            string n = tpd.gameObject.name;
            if (tpd.GetComponent<Camera>() != null) device = "<XRHMD>";
            else if (n.StartsWith("Left Controller")) device = "<XRController>{LeftHand}";
            else if (n.StartsWith("Right Controller")) device = "<XRController>{RightHand}";
            if (device == null) continue;

            bool isHmd = device == "<XRHMD>";
            string pos = isHmd ? "/centerEyePosition" : "/devicePosition";
            string rot = isHmd ? "/centerEyeRotation" : "/deviceRotation";

            if (tpd.positionInput.action == null)
            {
                var a = new InputAction(n + " Position", InputActionType.Value, device + pos, expectedControlType: "Vector3");
                if (isHmd) a.AddBinding("<XRHMD>/devicePosition");
                tpd.positionInput = new InputActionProperty(a);
                a.Enable();
            }
            if (tpd.rotationInput.action == null)
            {
                var a = new InputAction(n + " Rotation", InputActionType.Value, device + rot, expectedControlType: "Quaternion");
                if (isHmd) a.AddBinding("<XRHMD>/deviceRotation");
                tpd.rotationInput = new InputActionProperty(a);
                a.Enable();
            }
            if (tpd.trackingStateInput.action == null)
            {
                var a = new InputAction(n + " Tracking State", InputActionType.Value, device + "/trackingState", expectedControlType: "Integer");
                tpd.trackingStateInput = new InputActionProperty(a);
                a.Enable();
            }
        }
    }

    /// <summary>XR 컨트롤러(실제 기기 또는 시뮬레이터)가 연결되어 있는지</summary>
    public static bool HasXRController => XRController.rightHand != null || XRController.leftHand != null;
}
