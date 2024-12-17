'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    //add offerStatus in Candidates
    await queryInterface.addColumn('Candidates', 'offerStatus', {
      type: Sequelize.INTEGER,
      allowNull: true,
      // defaultValue: 1
    });
    //add offerStatusMessage in Candidates
    await queryInterface.addColumn('Candidates', 'offerStatusMessage', {
      type: Sequelize.JSONB,
      allowNull: false,
      defaultValue: [],
    });
  },

  down: async (queryInterface: any, Sequelize: any) => {
    //remove offerStatus in Candidates
    await queryInterface.removeColumn('Candidates', 'offerStatus');
    //remove offerStatusMessage in Candidates
    await queryInterface.removeColumn('Candidates', 'offerStatusMessage');
  },
};
