'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    //rename permanentLocation to preferredLocation in candidates and application
    await queryInterface.renameColumn(
      'Candidates',
      'permanentLocation',
      'preferredLocation',
    );
    await queryInterface.renameColumn(
      'Applications',
      'permanentLocation',
      'preferredLocation',
    );
  },

  down: async (queryInterface: any, Sequelize: any) => {
    //rename preferredLocation to permanentLocation in candidates and application

    await queryInterface.renameColumn(
      'Candidates',
      'preferredLocation',
      'permanentLocation',
    );
    await queryInterface.renameColumn(
      'Applications',
      'preferredLocation',
      'permanentLocation',
    );
  },
};
