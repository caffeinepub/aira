import Map "mo:core/Map";
import List "mo:core/List";
import Time "mo:core/Time";
import Principal "mo:core/Principal";
import Iter "mo:core/Iter";
import Int "mo:core/Int";
import Nat "mo:core/Nat";
import Runtime "mo:core/Runtime";
import Order "mo:core/Order";
import MixinAuthorization "authorization/MixinAuthorization";
import AccessControl "authorization/access-control";
import MixinStorage "blob-storage/Mixin";
import Storage "blob-storage/Storage";

actor {
  let accessControlState = AccessControl.initState();
  include MixinAuthorization(accessControlState);
  include MixinStorage();

  // Types
  public type VideoStatus = {
    #generating;
    #success;
    #failed;
    #copyrighted;
  };

  public type Video = {
    id : Nat;
    owner : Principal;
    prompt : Text;
    title : Text;
    status : VideoStatus;
    blobId : ?Text;
    likes : Nat;
    dislikes : Nat;
    timestamp : Int;
    isPublic : Bool;
    comments : [Comment];
  };

  public type Comment = {
    id : Nat;
    videoId : Nat;
    author : Principal;
    authorName : Text;
    text : Text;
    timestamp : Int;
  };

  public type UserProfile = {
    name : Text;
  };

  // Persistent storage
  var nextVideoId = 1;
  var nextCommentId = 1;

  let videos = Map.empty<Nat, Video>();
  let comments = Map.empty<Nat, List.List<Comment>>();
  let userProfiles = Map.empty<Principal, UserProfile>();

  module Video {
    public func compareByTimestamp(video1 : Video, video2 : Video) : Order.Order {
      Int.compare(video2.timestamp, video1.timestamp);
    };
  };

  // User profile functions
  public query ({ caller }) func getCallerUserProfile() : async ?UserProfile {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can access profiles");
    };
    userProfiles.get(caller);
  };

  public query ({ caller }) func getUserProfile(user : Principal) : async ?UserProfile {
    if (caller != user and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Can only view your own profile");
    };
    userProfiles.get(user);
  };

  public shared ({ caller }) func saveCallerUserProfile(profile : UserProfile) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can save profiles");
    };
    userProfiles.add(caller, profile);
  };

  // Video functions
  // Create new video (starts generating)
  public shared ({ caller }) func createVideo(prompt : Text, title : Text) : async Nat {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can create videos");
    };

    if (prompt.size() == 0 or title.size() == 0) {
      Runtime.trap("Prompt and title cannot be empty");
    };

    let videoId = nextVideoId;
    nextVideoId += 1;

    let video : Video = {
      id = videoId;
      owner = caller;
      prompt;
      title;
      status = #generating;
      blobId = null;
      likes = 0;
      dislikes = 0;
      timestamp = Time.now();
      isPublic = false;
      comments = [];
    };

    videos.add(videoId, video);
    videoId;
  };

  // Update video status (async to be called by external service)
  public shared ({ caller }) func updateVideoStatus(videoId : Nat, status : VideoStatus, blobId : ?Text) : async () {
    switch (videos.get(videoId)) {
      case (null) { Runtime.trap("Video not found") };
      case (?video) {
        if (caller != video.owner and not AccessControl.isAdmin(accessControlState, caller)) {
          Runtime.trap("Unauthorized: Only video owner or admin can update status");
        };
        let updatedVideo = { video with status; blobId };
        videos.add(videoId, updatedVideo);
      };
    };
  };

  // Delete video (owner only)
  public shared ({ caller }) func deleteVideo(videoId : Nat) : async () {
    switch (videos.get(videoId)) {
      case (null) { Runtime.trap("Video not found") };
      case (?video) {
        if (caller != video.owner and not (AccessControl.isAdmin(accessControlState, caller))) {
          Runtime.trap("Unauthorized: Only video owner or admin can delete");
        };
        videos.remove(videoId);
        comments.remove(videoId); // Remove associated comments
      };
    };
  };

  // Publish video
  public shared ({ caller }) func publishVideo(videoId : Nat) : async () {
    switch (videos.get(videoId)) {
      case (null) { Runtime.trap("Video not found") };
      case (?video) {
        if (caller != video.owner) {
          Runtime.trap("Unauthorized: Only video owner can publish");
        };

        if (video.status != #success) { Runtime.trap("Only successfully generated videos can be published.") };

        let updatedVideo = { video with isPublic = true };
        videos.add(videoId, updatedVideo);
      };
    };
  };

  // Like video
  public shared ({ caller }) func likeVideo(videoId : Nat) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can like videos");
    };

    switch (videos.get(videoId)) {
      case (null) { Runtime.trap("Video not found") };
      case (?video) {
        let updatedVideo = { video with likes = video.likes + 1 };
        videos.add(videoId, updatedVideo);
      };
    };
  };

  // Dislike video
  public shared ({ caller }) func dislikeVideo(videoId : Nat) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can dislike videos");
    };

    switch (videos.get(videoId)) {
      case (null) { Runtime.trap("Video not found") };
      case (?video) {
        let updatedVideo = { video with dislikes = video.dislikes + 1 };
        videos.add(videoId, updatedVideo);
      };
    };
  };

  // Add comment
  public shared ({ caller }) func addComment(videoId : Nat, text : Text, authorName : Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can add comments");
    };

    if (text.size() == 0 or authorName.size() == 0) {
      Runtime.trap("Comment text and author name cannot be empty");
    };

    switch (videos.get(videoId)) {
      case (null) { Runtime.trap("Video not found") };
      case (_) {}; // Acknowledge result
    };

    let commentId = nextCommentId;
    nextCommentId += 1;

    let comment : Comment = {
      id = commentId;
      videoId;
      author = caller;
      authorName;
      text;
      timestamp = Time.now();
    };

    // Add to video comments
    let existingComments = switch (comments.get(videoId)) {
      case (?list) { list };
      case (null) { List.empty<Comment>() };
    };
    existingComments.add(comment);
    comments.add(videoId, existingComments);
  };

  // Get video feed (public videos only)
  public query ({ caller }) func getVideoFeed() : async [Video] {
    let allVideos = videos.values().toArray();
    let publicVideos = List.empty<Video>();

    for (video in allVideos.values()) {
      if (video.isPublic and video.status == #success) {
        // Get comments for this video
        let videoComments = switch (comments.get(video.id)) {
          case (null) { List.empty<Comment>() };
          case (?list) { list };
        };
        let videoWithComments = { video with comments = videoComments.toArray() };
        publicVideos.add(videoWithComments);
      };
    };

    publicVideos.toArray().sort(Video.compareByTimestamp);
  };

  // Get my videos
  public query ({ caller }) func getMyVideos() : async [Video] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view their videos");
    };

    let allVideos = videos.values().toArray();
    let filteredVideos = List.empty<Video>();

    for (video in allVideos.values()) {
      if (video.owner == caller) {
        filteredVideos.add(video);
      };
    };
    filteredVideos.toArray();
  };

  // Get video comments
  public query ({ caller }) func getVideoComments(videoId : Nat) : async [Comment] {
    switch (videos.get(videoId)) {
      case (null) { Runtime.trap("Video not found") };
      case (?video) {
        // Allow if video is public, or caller is owner, or caller is admin
        if (not video.isPublic and caller != video.owner and not AccessControl.isAdmin(accessControlState, caller)) {
          Runtime.trap("Unauthorized: Cannot view comments for private videos");
        };
        
        switch (comments.get(videoId)) {
          case (null) { [] };
          case (?list) { list.toArray() };
        };
      };
    };
  };

  // Get single video
  public query ({ caller }) func getVideo(videoId : Nat) : async Video {
    switch (videos.get(videoId)) {
      case (null) { Runtime.trap("Video not found") };
      case (?video) {
        // Allow if video is public, or caller is owner, or caller is admin
        if (not video.isPublic and caller != video.owner and not AccessControl.isAdmin(accessControlState, caller)) {
          Runtime.trap("Unauthorized: Cannot view private videos");
        };
        video;
      };
    };
  };
};
