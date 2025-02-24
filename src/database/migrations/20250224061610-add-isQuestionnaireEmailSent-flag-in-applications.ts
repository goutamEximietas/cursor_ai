'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    //add otp in Applications
    await queryInterface.addColumn('Applications', 'isQuestionnaireEmailSent', {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    });
  },

  down: async (queryInterface: any, Sequelize: any) => {
    //remove otp from Applications
    await queryInterface.removeColumn(
      'Applications',
      'isQuestionnaireEmailSent',
    );
  },
};
