import { Component, ComponentType, Dispatch } from 'react';
import { connect } from 'react-redux';
import { withRouter } from 'react-router-dom';
import { compose } from 'redux';

import withAuthRedirect from 'src/components/hoc/withAuthRedirect';
import { AuthActionsType } from 'src/redux/authReducer';
import {
  ProfileActionsTypes,
  getStatusThunkCreator,
  sendPhotoThunkCreator,
  setUserProfileThunkCreator,
  updateStatusThunkCreator,
} from 'src/redux/profilePageReducer';
import { CommonThunkType } from 'src/redux/redux-store';
import { ProfileType, SaveProfilePhoto } from 'src/types';

import Profile from './Profile';

export type Props = {
  userId: number;
  setUserProfile: (userId: number) => void;
  getStatus: (userId: number) => void;
  match: { params: { userId: number } };
  profile: ProfileType;
  updateStatus: (
    status: string
  ) => (dispatch: Dispatch<ProfileActionsTypes>) => void;
  sendPhoto: SaveProfilePhoto;
  status: string;
  setMyProfile: () => CommonThunkType<AuthActionsType>;
};

class ProfileContainer extends Component<Props> {
  refreshProfile() {
    const { setUserProfile, getStatus } = this.props;
    let userId = this.props.match.params.userId;
    if (!userId) {
      userId = this.props.userId;
    }
    setUserProfile(userId);
    getStatus(userId);
  }

  componentDidMount() {
    this.refreshProfile();
  }

  componentDidUpdate(prevProps: { match: { params: { userId: number } } }) {
    if (this.props.match.params.userId !== prevProps.match.params.userId) {
      this.refreshProfile();
    }
  }

  render() {
    return (
      <Profile
        {...this.props}
        profile={this.props.profile}
        isOwner={this.props.profile?.userId === this.props.userId}
      />
    );
  }
}

const mapStateToProps = (state: {
  profilePage: { profile: ProfileType; status: string };
  auth: { userId: number };
}) => ({
  profile: state.profilePage.profile,
  status: state.profilePage.status,
  userId: state.auth.userId,
});

export default compose(
  connect(mapStateToProps, {
    setUserProfile: setUserProfileThunkCreator,
    getStatus: getStatusThunkCreator,
    updateStatus: updateStatusThunkCreator,
    sendPhoto: sendPhotoThunkCreator,
  }),
  withRouter,
  withAuthRedirect
)(ProfileContainer) as ComponentType;
